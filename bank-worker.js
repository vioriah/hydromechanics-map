self.window=self;
importScripts('math-engine.js?v=keys1','plane-sections.js?v=notes1','solid-sections.js?v=keys1','quadrature.js?v=keys1','companion.js?v=dew1','field-solve.js?v=dew1','open-flux.js?v=dew1','explain.js?v=keys1','iterated.js?v=keys1','bank-calc.js?v=keys1');
onmessage=e=>{try{postMessage({data:BankCalc.solve(e.data)})}catch(err){postMessage({error:err.message})}};
