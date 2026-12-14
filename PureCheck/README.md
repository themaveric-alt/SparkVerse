# PureCheck

PureCheck helps people examine food labels, compare products, and share ingredient awareness cards. Its web interface offers product search, barcode scanning, label photo OCR, ingredient explanations, comparisons, and downloadable cards. The 1GB Light option reduces visual effects.

This Android project is a small WebView shell for the existing PureCheck site. It needs internet access and a current Android System WebView. The site currently uses private ChatGPT access. Authentication within Android WebView has not been verified. External links open in the browser.

The Android source targets Android 8.0 and newer, including Android Go devices with a compatible WebView. Performance and scanner functionality still require physical-device testing. The WebView shell supports image selection and requests camera permission for barcode scanning. Photo OCR downloads its recognition engine, which can use substantial memory. Awareness card download and native share support are not implemented in this shell.

The included GitHub Actions workflow builds a debug APK. Debug APKs are for testing and are not signed for Play Store distribution. The app does not provide medical advice. Ingredient scores are editorial and cannot establish whether a product is safe for a particular person.

Developed for Trenish Chaturvedi.
