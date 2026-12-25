self.window=self;
importScripts('math-engine.js?v=notes1','plane-sections.js?v=notes1','solid-sections.js?v=notes1','quadrature.js?v=notes1','companion.js?v=notes1','field-solve.js?v=9','open-flux.js?v=9','explain.js','iterated.js','bank-calc.js?v=notes1');
onmessage=e=>{try{postMessage({data:BankCalc.solve(e.data)})}catch(err){postMessage({error:err.message})}};
