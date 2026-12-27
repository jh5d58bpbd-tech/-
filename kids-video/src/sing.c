/* 歌・台詞の合成。標準入力: 1行目 "N flag alpha halftone lf0_gv", 続けてN行のラベル、その後N行の「開始Hz 終了Hz」(0=そのまま)。
   出力: raw float64 48kHz と、音素の終了フレーム */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include "HTS_engine.h"
int main(int c,char**v){
 HTS_Engine e; HTS_Engine_initialize(&e); char*vo[1]={v[1]};
 if(!HTS_Engine_load(&e,vo,1))return 2;
 int n,fl;double al,ht,sp; if(scanf("%d %d %lf %lf %lf\n",&n,&fl,&al,&ht,&sp)!=5)return 3;
 char**L=malloc(n*sizeof(char*)); static char b[8192];
 for(int i=0;i<n;i++){fgets(b,8192,stdin);b[strcspn(b,"\n")]=0;L[i]=strdup(b);}
 HTS_Engine_set_phoneme_alignment_flag(&e,fl); if(al>0)HTS_Engine_set_alpha(&e,al);
 HTS_Engine_add_half_tone(&e,ht); if(sp>0)HTS_Engine_set_speed(&e,sp);

 if(!HTS_Engine_generate_state_sequence_from_strings(&e,L,n))return 4;
 int ns=HTS_Engine_get_nstate(&e);
 if(fl)for(int i=0;i<n*ns;i++)e.sss.sstream[1].gv_switch[i]=FALSE; /* 音程には分散補正をかけない */
 for(int i=0;i<n;i++){double a,z;scanf("%lf %lf",&a,&z);
  if(a>0)for(int s=0;s<ns;s++){double f=log(a)+(log(z)-log(a))*(s+.5)/ns;
   HTS_Engine_set_state_mean(&e,1,i*ns+s,0,f);HTS_Engine_set_state_mean(&e,1,i*ns+s,1,0);HTS_Engine_set_state_mean(&e,1,i*ns+s,2,0);
   double*q=e.sss.sstream[1].vari[i*ns+s];q[0]=1e-4;q[1]=3e-4;q[2]=1e-3;}} /* 音程を楽譜どおりに。変化量の縛りはゆるめる */
 if(!HTS_Engine_generate_parameter_sequence(&e)||!HTS_Engine_generate_sample_sequence(&e))return 5;
 FILE*o=fopen(v[2],"wb");int m=HTS_Engine_get_nsamples(&e);
 for(int i=0;i<m;i++){double x=HTS_Engine_get_generated_speech(&e,i);fwrite(&x,8,1,o);}fclose(o);
 int t=0;for(int i=0;i<n;i++){for(int s=0;s<ns;s++)t+=HTS_Engine_get_state_duration(&e,i*ns+s);printf("%d\n",t);}
}
