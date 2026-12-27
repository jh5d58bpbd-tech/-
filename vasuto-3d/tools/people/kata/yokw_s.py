import numpy as np
from scipy.sparse import coo_matrix
def smooth(p,f,it):
    e=np.unique(np.sort(np.vstack([f[:,:2],f[:,1:],f[:,[2,0]]]),1),axis=0); A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(p),)*2).tocsr(); dg=np.asarray(A.sum(1)).clip(1)
    for i in range(it):
        for l in(.5,-.52): p=p+l*(A@p/dg-p)
    return p
