import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
def key(path):
    im=np.asarray(Image.open(path).convert('RGB')).astype(float)
    R,G,B=im[...,0],im[...,1],im[...,2]
    g=G-np.maximum(R,B)
    alpha=np.clip(1-(g-50)/70,0,1)
    # kill the gemini sparkle (bottom right corner)
    sp=(R>150)&(B>150)&(G>170); sp[:600,:]=False; sp[:,:1180]=False; alpha[sp]=0
    m=alpha>0.5
    lab,n=ndimage.label(m)
    return im,alpha,lab,n
if __name__=='__main__':
    name,path=sys.argv[1],sys.argv[2]
    im,alpha,lab,n=key(path)
    sizes=ndimage.sum(alpha>0.5,lab,range(1,n+1)); objs=ndimage.find_objects(lab)
    vis=Image.open(path).convert('RGB'); d=ImageDraw.Draw(vis)
    for i,(sl,s) in enumerate(zip(objs,sizes)):
        if s<800: continue
        d.rectangle([sl[1].start,sl[0].start,sl[1].stop,sl[0].stop],outline=(255,0,255),width=2)
        d.text((sl[1].start+3,sl[0].start+3),str(i+1),fill=(255,255,255))
        print(name,i+1,int(s),'x',sl[1].start,sl[1].stop,'y',sl[0].start,sl[0].stop)
    vis.save(f'lab-{name}.png')
