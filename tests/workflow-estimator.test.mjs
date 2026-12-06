import {test} from "node:test";
import assert from "node:assert/strict";
import {initialEstimator,calculateEstimator,normalizeEstimatorInput} from "../src/app/tools/workflow-estimator/estimator.ts";

test("default scenario uses 48 working weeks and includes both costs",()=>{
 const r=calculateEstimator(initialEstimator);
 assert.deepEqual({...r,payback:undefined},{baselineHours:1152,recovered:288,annualGross:144000,firstYearNet:24000,subsequentAnnualNet:124000,payback:undefined,hoursRemaining:864});
 assert.equal(r.payback.toFixed(1),"9.7");
});
test("independent four-person scenario",()=>{
 const r=calculateEstimator({people:4,hours:3,workingWeeks:48,rate:400,reduction:50,setup:60000,maintenance:20000});
 assert.equal(r.baselineHours,576); assert.equal(r.recovered,288); assert.equal(r.annualGross,115200);
 assert.equal(r.firstYearNet,35200); assert.equal(r.subsequentAnnualNet,95200); assert.equal(r.payback.toFixed(1),"7.6");
});
test("zero reduction has negative net and no payback",()=>{
 const r=calculateEstimator({...initialEstimator,reduction:0});
 assert.equal(r.recovered,0); assert.equal(r.annualGross,0); assert.equal(r.firstYearNet,-120000);
 assert.equal(r.subsequentAnnualNet,-20000); assert.equal(r.payback,null);
});
test("working weeks affect all annual values",()=>{
 const r=calculateEstimator({...initialEstimator,workingWeeks:52});
 assert.equal(r.baselineHours,1248); assert.equal(r.recovered,312); assert.equal(r.annualGross,156000);
 assert.equal(r.firstYearNet,36000);
});
test("headcount and working weeks are bounded whole numbers",()=>{
 assert.equal(normalizeEstimatorInput("people","2.5"),3);
 assert.equal(normalizeEstimatorInput("people","-4"),1);
 assert.equal(normalizeEstimatorInput("people","999"),500);
 assert.equal(normalizeEstimatorInput("workingWeeks","53"),52);
 assert.equal(normalizeEstimatorInput("workingWeeks","0"),1);
 assert.equal(normalizeEstimatorInput("workingWeeks","47.8"),48);
});
test("invalid and out-of-range input cannot corrupt results",()=>{
 assert.equal(normalizeEstimatorInput("rate","Infinity"),500);
 assert.equal(normalizeEstimatorInput("hours","bad"),4);
 assert.equal(normalizeEstimatorInput("reduction","130"),100);
 assert.equal(normalizeEstimatorInput("setup","-1"),0);
 assert.equal(normalizeEstimatorInput("hours","0.25"),0.25);
});
test("maintenance consuming gross value prevents payback; no setup with positive net is immediate",()=>{
 assert.equal(calculateEstimator({...initialEstimator,maintenance:144000}).payback,null);
 assert.equal(calculateEstimator({...initialEstimator,maintenance:150000}).payback,null);
 assert.equal(calculateEstimator({...initialEstimator,setup:0}).payback,0);
});
test("fractional hours are preserved and complete recovery leaves no time remaining",()=>{
 const r=calculateEstimator({...initialEstimator,people:1,hours:0.25,workingWeeks:1,reduction:100});
 assert.equal(r.recovered,0.25);assert.equal(r.hoursRemaining,0);assert.equal(r.annualGross,125);
});
