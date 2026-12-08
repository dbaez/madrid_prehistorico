import sys
from PIL import Image
out=sys.argv[1]; names=sys.argv[2:]
ims=[Image.open('/home/claude/shots/'+n+'.png') for n in names]
cols=2; rows=(len(ims)+1)//2
W=Image.new('RGB',(1180*cols,820*rows))
for i,im in enumerate(ims): W.paste(im,((i%cols)*1180,(i//cols)*820))
W.resize((int(1180*cols*0.75),int(820*rows*0.75))).save('/home/claude/shots/'+out+'.png')
