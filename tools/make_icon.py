from PIL import Image
src = Image.open(r"D:\Master Local APP\aozora-letter\public\cg\title.jpg")
w, h = src.size
# 以两位女主为中心裁正方形（人物在画面中下部）
side = h
cx = w // 2
cy = int(h * 0.68)
box = (max(0, cx - side // 2), max(0, min(h - side, cy - side // 2)), min(w, cx + side // 2), max(side, min(h, cy + side // 2)))
img = src.crop(box).resize((1024, 1024), Image.LANCZOS).convert("RGBA")
img.save(r"D:\Master Local APP\aozora-letter\src-tauri\icons\app.png", "PNG")
print("ok", img.size)
