# Desktop Resources

Place the following files here before packaging:

- `icon.ico` — 256×256 Windows application icon (ICO format, multi-resolution)
- `icon.png` — 512×512 PNG source (used for Linux/macOS if ever needed)

The build will fail without `icon.ico`. You can generate one from a PNG with:

```bash
npx @electron/packager . --icon icon.png   # or use ImageMagick / online converters
```
