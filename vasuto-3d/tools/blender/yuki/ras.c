#include <math.h>
#include <string.h>
// 正投影のZバッファ（zが大きいほど手前）
void ras(const double*p,const double*z,const int*f,long nf,int W,int H,int*fb,float*bc,float*zb){
 for(long i=0;i<nf;i++){int a=f[3*i],b=f[3*i+1],c=f[3*i+2];double ax=p[2*a],ay=p[2*a+1],bx=p[2*b],by=p[2*b+1],cx=p[2*c],cy=p[2*c+1];
  double A=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax); if(fabs(A)<1e-12)continue; int x0=(int)floor(fmin(ax,fmin(bx,cx))-.5),x1=(int)ceil(fmax(ax,fmax(bx,cx))),y0=(int)floor(fmin(ay,fmin(by,cy))-.5),y1=(int)ceil(fmax(ay,fmax(by,cy)));
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=W)x1=W-1;if(y1>=H)y1=H-1;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){double px=x+.5,py=y+.5;double w1=((px-ax)*(cy-ay)-(py-ay)*(cx-ax))/A,w2=((bx-ax)*(py-ay)-(by-ay)*(px-ax))/A,w0=1-w1-w2;if(w0<-1e-6||w1<-1e-6||w2<-1e-6)continue;
   double d=w0*z[a]+w1*z[b]+w2*z[c];long o=(long)y*W+x;if(d>zb[o]){zb[o]=d;fb[o]=i;bc[3*o]=w0;bc[3*o+1]=w1;bc[3*o+2]=w2;}}}}
