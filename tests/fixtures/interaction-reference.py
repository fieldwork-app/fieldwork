# The reference for tests/regression-interaction.test.mjs: synthetic rows and statsmodels fits of x * m.
# Run from the Validation Lab: .venv/bin/python -I <this file> tests/fixtures/interaction-reference.json
import json,sys,numpy as np,pandas as pd,statsmodels,statsmodels.formula.api as smf,statsmodels.api as sm
rng=np.random.default_rng(20261220)
n=240
temp=np.round(rng.normal(25,3,n),2)
zone=rng.choice(['coast','hills','plain'],n)
pop=rng.integers(800,5000,n)
lam=np.exp(-6+0.08*temp+np.select([zone=='hills',zone=='plain'],[0.4,-0.3],0)+np.select([zone=='hills',zone=='plain'],[-0.05,0.04],0)*(temp-25)+np.log(pop))
cases=rng.poisson(lam)
sex=rng.choice(['F','M'],n); age=rng.choice(['<40','40-59','60+'],n)
eta=-1+0.5*(sex=='M')+np.select([age=='40-59',age=='60+'],[0.3,0.8],0)+np.select([age=='40-59',age=='60+'],[0.2,-0.6],0)*(sex=='M')
ill=np.where(rng.random(n)<1/(1+np.exp(-eta)),'yes','no')
dose=np.round(rng.uniform(0,10,n),2); weight=np.round(rng.normal(70,10,n),1)
bp=np.round(100+2*dose+0.3*weight+0.05*dose*weight+rng.normal(0,5,n),2)
df=pd.DataFrame(dict(temp=temp,zone=zone,pop=pop,logpop=np.log(pop),cases=cases,sex=sex,age=age,ill=ill,dose=dose,weight=weight,bp=bp))
df["ill01"]=(df.ill=="yes").astype(int)
def dump(res,within=None):
    out={'params':res.params.to_dict(),'bse':res.bse.to_dict(),'pvalues':res.pvalues.to_dict()}
    ci=res.conf_int();out['lower']=ci[0].to_dict();out['upper']=ci[1].to_dict()
    if within:
        cov=res.cov_params();w={}
        for name,(a,b) in within.items():
            v=cov.loc[a,a]+(cov.loc[b,b]+2*cov.loc[a,b] if b else 0);w[name]={'coef':res.params[a]+(res.params[b] if b else 0),'se':float(np.sqrt(v))}
        out['within']=w
    return out
pois=smf.glm('cases ~ temp + zone + temp:zone',df,family=sm.families.Poisson(),offset=df.logpop).fit()
logi=smf.glm('ill01 ~ sex + age + sex:age',df,family=sm.families.Binomial()).fit()
lin=smf.ols('bp ~ dose + weight + dose:weight',df).fit()
ref={'statsmodels':statsmodels.__version__,
 'poisson':dump(pois,{'coast':('temp',None),'hills':('temp','temp:zone[T.hills]'),'plain':('temp','temp:zone[T.plain]')}),
 'logistic':dump(logi,{'40-59':('sex[T.M]',None),'<40':('sex[T.M]','sex[T.M]:age[T.<40]'),'60+':('sex[T.M]','sex[T.M]:age[T.60+]')}),
 'linear':dump(lin)}
json.dump({'rows':df.drop(columns=[]).to_dict(orient='records'),'reference':ref},open(sys.argv[1],'w'),indent=0,default=float)
print(pois.params,logi.params,lin.params,sep='\n')
