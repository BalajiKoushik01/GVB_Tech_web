export const initialEstimator = {people:6,hours:4,workingWeeks:48,rate:500,reduction:25,setup:100000,maintenance:20000};
export type EstimatorValues = typeof initialEstimator;
export type EstimatorKey = keyof EstimatorValues;

export const inputLimits: Record<EstimatorKey, {min:number,max:number,whole?:boolean}> = {
  people:{min:1,max:500,whole:true},
  hours:{min:0,max:80},
  workingWeeks:{min:1,max:52,whole:true},
  rate:{min:0,max:100000},
  reduction:{min:0,max:100},
  setup:{min:0,max:100000000},
  maintenance:{min:0,max:100000000}
};

export function normalizeEstimatorInput(key:EstimatorKey, raw:string|number):number {
  const {min,max,whole}=inputLimits[key];
  const n=Number(raw);
  if(!Number.isFinite(n)) return initialEstimator[key];
  const clamped=Math.min(max,Math.max(min,n));
  return whole?Math.round(clamped):clamped;
}

export function calculateEstimator(values:EstimatorValues) {
  const baselineHours=values.people*values.hours*values.workingWeeks;
  const recovered=baselineHours*values.reduction/100;
  const annualGross=recovered*values.rate;
  const firstYearNet=annualGross-values.setup-values.maintenance;
  const subsequentAnnualNet=annualGross-values.maintenance;
  const payback=subsequentAnnualNet>0?values.setup/subsequentAnnualNet*12:null;
  const hoursRemaining=baselineHours-recovered;
  return {baselineHours,recovered,annualGross,firstYearNet,subsequentAnnualNet,payback,hoursRemaining};
}
