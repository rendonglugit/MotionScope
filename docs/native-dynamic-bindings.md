# 原生动态槽位接入参考（Android / iOS）
通过 MotionScope 动态资源页的「复制绑定契约」生成当前素材实际 key、类型、尺寸、业务字段及预览参数；不能用显示名称替代原始 key。以下是公开 SDK 的接入片段（依赖、初始化、播放、生命周期需由实际项目补齐），**没有在 Android/iOS 工程中编译或真机验证**。应固定公司实际 SDK 版本和素材 SHA-256，再复测。

## SVGA
Android（官方 [动态 API](https://github.com/svga/SVGAPlayer-Android/wiki/APIs)；如使用 svga-next，检查其具体版本的兼容接口）：

```kotlin
val dynamic = SVGADynamicEntity()
dynamic.setDynamicImage(avatarBitmap, avatarKey)
val paint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
    color = Color.WHITE
    textSize = nicknameSizePx
    typeface = Typeface.DEFAULT_BOLD
}
dynamic.setDynamicText(nickname, paint, nicknameKey)
svgaView.setVideoItem(videoEntity, dynamic)
```

iOS ([SVGAPlayer API](https://github.com/svga/SVGAPlayer-iOS/wiki/APIs)):
```objc
[player setImage:avatarImage forKey:avatarKey];
[player setAttributedText:styledNickname forKey:nicknameKey];
```
图像和文字在同一 imageKey 上是两个独立行为；复杂换行/RTL 使用项目的 StaticLayout/NSAttributedString，保持相同裁剪与尺寸。Web 叠字不能等同原生排版。

## PAG
Android（[PAGFile](https://pag.io/apis/android/reference/org/libpag/PAGFile.html)）：
```kotlin
// 契约 text:2 -> 2；image:0 -> 0。先校验 getEditableIndices。
val document = pagFile.getTextData(textIndex)
document.text = nickname
pagFile.replaceText(textIndex, document)
pagFile.replaceImage(imageIndex, PAGImage.FromBitmap(avatarBitmap))
pagView.setComposition(pagFile)
```
iOS（[PAGFile](https://pag.io/apis/ios/Classes/PAGFile.html)）：
```objc
PAGText *document = [pagFile getTextData:textIndex];
document.text = nickname;
[pagFile replaceText:textIndex data:document];
[pagFile replaceImage:imageIndex data:avatarPAGImage];
[pagView setComposition:pagFile];
```
相同可编辑索引的多个图层一起替换；每次独立播放基于原始副本，不污染其他用户实例。注册业务所需字体（原生 SDK 支持的格式/版本需核对）。

## VAP / YYEVA
按 MP4 导出配置中的 srcTag / effectTag 完整精确匹配（包括方括号），不要按显示标签或推测的字段顺序绑定。图片使用已解码并按 slot fit 处理的 Bitmap/UIImage；文字采用项目既定的 font/overflow 规则。每次异步回调必须完成一次，资源释放回调遵循 SDK 所有权约定。

Android 旧版开源 VAP（[IFetchResource](https://github.com/Tencent/vap/blob/master/Android/README.md)）：
```kotlin
// 实现 IFetchResource；exactTag、bitmapFor、textFor 为项目自己的映射函数。
override fun fetchImage(resource: Resource, result: (Bitmap?) -> Unit) {
    result(bitmapFor(exactTag(resource)))
}
override fun fetchText(resource: Resource, result: (String?) -> Unit) {
    result(textFor(exactTag(resource)))
}
override fun releaseResource(resources: List<Resource>) { /* 遵循项目所有权约定 */ }
```
iOS 旧版 QGVA（[官方 iOS 目录](https://github.com/Tencent/vap/tree/master/iOS)）：delegate 的 `contentForVapTag:resource:` 通过 tag 返回文字或图片标识，`loadVapImageWithURL:context:completion:` 以已准备 UIImage 完成；新 VAP Pro/TCEffectPlayer 参照 [官方 API 迁移说明](https://github.com/Tencent/vap/blob/master/docs/API_MIGRATION_en.md)，避免混用旧版回调。不要将 Web 预渲染文字的结果当成原生文字布局。

Android YYEVA（[IEvaFetchResource](https://github.com/yylive/YYEVA-Android)）：
```kotlin
override fun setImage(resource: EvaResource, result: (Bitmap?) -> Unit) {
    result(bitmapFor(exactTag(resource)))
}
override fun setText(resource: EvaResource, result: (String?) -> Unit) {
    result(textFor(exactTag(resource)))
}
override fun releaseSrc(resources: List<EvaResource>) { /* 项目负责资源所有权 */ }
```
iOS YYEVA（[官方 README](https://github.com/yylive/YYEVA-iOS/blob/main/README_en.md)）：
```objc
[player setImageUrl:localAvatarPath forKey:imageEffectTag];
[player setText:nickname forKey:textEffectTag];
[player play:file];
```
VAP 开源版本已进入维护迁移期，商用 SDK 版本、协议、授权与支持策略需单独确认。

## Lottie
Android（[动态属性 / KeyPath](https://github.com/airbnb/lottie/blob/master/android.md#dynamic-properties) / [LottieAnimationView](https://github.com/airbnb/lottie-android/blob/master/lottie/src/main/java/com/airbnb/lottie/LottieAnimationView.java)）：
```kotlin
animationView.updateBitmap(assetId, avatarBitmap)
// 适用于支持 LottieProperty.TEXT 的 SDK；真实 AE 图层 KeyPath 需由开发确认。
animationView.addValueCallback(
    KeyPath("nickname_layer"),
    LottieProperty.TEXT,
    LottieValueCallback(nickname)
)
```
iOS（[AnimationImageProvider](https://github.com/airbnb/lottie-ios/blob/master/Sources/Public/ImageProvider/AnimationImageProvider.swift) / [AnimationTextProvider](https://github.com/airbnb/lottie-ios/blob/master/Sources/Public/TextProvider/AnimationTextProvider.swift)）：
```swift
// 实现对应版本的 provider，图片按 ImageAsset ID，文本按实际 AnimationKeypath 匹配。
animationView.imageProvider = verifiedImageProvider
animationView.textProvider = verifiedTextProvider
```
MotionScope 的 root/index 或 asset/index 是 JSON 层路径，**不等于原生 KeyPath**；使用图层名及实际层级定位，避免用内部索引当业务绑定名。字形导出可能没有阿拉伯语或 Emoji 所需字形。

## Spine
官方 [Runtime Skins](https://en.esotericsoftware.com/spine-runtime-skins)；按目标 SDK 的 Skin API 构建一个独立皮肤，合并需要的 skins，再按 slot index + attachment key 复制普通 region attachment 并替换 texture region，重新计算区域和 setup pose。MotionScope 契约 ID 是 `[skinName, slotName, attachmentName]` 的 JSON 字符串。不改写共享 SkeletonData，不将普通 region 流程用于 mesh/sequence。Spine Runtime 有独立许可。

## 正式验收要求
- 逐项确认设计提供的素材契约：sender/receiver 的名字和头像、combo、房间名、必要/可选字段、默认值、适配、可见时间。
- 中文/英文、长文本、Arabic RTL、Emoji/组合字符、空值、横纵头像、缺省头像；两种主题、背景和 9:16 遮挡。
- 固定素材包与测试图片 SHA-256、字体版本、SDK 版本、设备/系统及截图时间点。对比 Web/Android/iOS 时视频为近似帧，不能用网页差异百分比作为自动通过结论。
- 真机测第一次加载、连续播放、并发礼物、资源切换和错误回调，记录真实帧耗时、内存、掉帧；当前页面不测这些原生性能。
