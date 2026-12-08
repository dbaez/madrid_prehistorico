import cv2, numpy as np, sys
pref, sal = sys.argv[1], sys.argv[2]
n = sys.argv[3:] or ['lado','frente','detras','arriba','tres','bajo_vientre','beber_lado','beber_tres']
ims = [cv2.resize(cv2.imread(f'{pref}_{x}.png'), (550, 350)) for x in n]
while len(ims) % 2: ims.append(np.zeros_like(ims[0]))
cv2.imwrite(sal, np.vstack([np.hstack(ims[i:i+2]) for i in range(0, len(ims), 2)]))
