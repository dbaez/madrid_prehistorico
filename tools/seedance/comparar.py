# hoja de comparación: arriba referencia 3D (frames del vuelo), abajo resultado de Seedance
import cv2, numpy as np, sys, os
video, t0, t1, sal = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
n = 7
cap = cv2.VideoCapture(video); N = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)); fps = cap.get(cv2.CAP_PROP_FPS)
fr = []
ok, f = cap.read()
while ok: fr.append(f); ok, f = cap.read()
N = len(fr)
top, bot = [], []
for i in range(n):
    u = i / (n - 1)
    a = cv2.imread('/home/claude/vuelo3_f/f_%05d.jpg' % int(round((t0 + u * (t1 - t0 - 1/24)) * 24)))
    b = fr[min(N - 1, int(round(u * (N - 1))))]
    a = cv2.resize(a, (427, 240)); b = cv2.resize(b, (427, 240))
    cv2.putText(b, '%.1fs' % (u * (N - 1) / fps), (6, 20), 0, 0.55, (255, 255, 255), 2)
    top.append(a); bot.append(b)
h = lambda l: np.vstack([np.hstack(l[:4]), np.hstack(l[4:] + [np.zeros_like(l[0])])])
cv2.imwrite(sal, np.vstack([h(top), h(bot)]), [cv2.IMWRITE_JPEG_QUALITY, 88])
cv2.imwrite(sal.replace('.jpg', '_ultimo.png'), fr[-1])
print(N, fps, fr[0].shape)
