// ============================================
// TAYLOR RULE OBSERVATORY - Core Engine
// All analysis runs in-browser. No backend.
// ============================================

/* ---------- CONFIG ---------- */
const MODEL_DEFS = {
  M1:  { label: 'M1: PCE + CBO Gap',           color: '#C0392B', family: 'CBO',         orient: 'Backward',
         q_infl: 'pce_inflation',       q_gap: 'output_gap_cbo',        m_infl: 'pce_inflation',       m_gap: null },
  M2:  { label: 'M2: Core PCE + CBO Gap',        color: '#E67E22', family: 'CBO',         orient: 'Backward',
         q_infl: 'core_pce_inflation',  q_gap: 'output_gap_cbo',        m_infl: 'core_pce_inflation',  m_gap: null },
  M3:  { label: 'M3: PCE + Okun (FRED)',         color: '#D4A017', family: 'FRED-Okun',   orient: 'Backward',
         q_infl: 'pce_inflation',       q_gap: 'okun_gap_fred_backward', m_infl: 'pce_inflation',       m_gap: 'okun_gap_fred_backward' },
  M4:  { label: 'M4: Core PCE + Okun (FRED)',    color: '#2E7D32', family: 'FRED-Okun',   orient: 'Backward',
         q_infl: 'core_pce_inflation',  q_gap: 'okun_gap_fred_backward', m_infl: 'core_pce_inflation',  m_gap: 'okun_gap_fred_backward' },
  M5:  { label: 'M5: PCE + Okun (SPF Back)',     color: '#008080', family: 'SPF-Okun',    orient: 'Backward',
         q_infl: 'pce_inflation',       q_gap: 'okun_gap_ubar_backward', m_infl: 'pce_inflation',       m_gap: 'okun_gap_ubar_backward' },
  M6:  { label: 'M6: Core PCE + Okun (SPF Back)', color: '#2E75B6', family: 'SPF-Okun',   orient: 'Backward',
         q_infl: 'core_pce_inflation',  q_gap: 'okun_gap_ubar_backward', m_infl: 'core_pce_inflation',  m_gap: 'okun_gap_ubar_backward' },
  M7:  { label: 'M7: Cleveland 1yr + Okun (Fwd)',  color: '#7B5EA7', family: 'SPF-Okun',    orient: 'Forward',
         q_infl: 'expinf1yr',           q_gap: 'okun_gap_ubar_forward',  m_infl: 'expinf1yr',           m_gap: 'okun_gap_ubar_forward' },
  M8:  { label: 'M8: Michigan + Okun (Fwd)',      color: '#C71585', family: 'SPF-Okun',    orient: 'Forward',
         q_infl: 'umich_expinf',        q_gap: 'okun_gap_ubar_forward',  m_infl: 'umich_expinf',        m_gap: 'okun_gap_ubar_forward' },
  M9:  { label: 'M9: SPF PCE + Okun (Fwd)',       color: '#1B2A4A', family: 'SPF-Okun',    orient: 'Forward',
         q_infl: 'spf_pce_1yr',         q_gap: 'okun_gap_ubar_forward', m_infl: 'spf_pce_1yr',         m_gap: 'okun_gap_ubar_forward' },
  M10: { label: 'M10: SPF Core PCE + Okun (Fwd)',  color: '#8B4513', family: 'SPF-Okun',    orient: 'Forward',
         q_infl: 'spf_corepce_1yr',     q_gap: 'okun_gap_ubar_forward', m_infl: 'spf_corepce_1yr',     m_gap: 'okun_gap_ubar_forward' }
};

const REGIME_LABELS = [
  '1. Great Moderation',
  '2. Pre-GFC Deviation',
  '3. GFC & ZLB',
  '4. Normalization',
  '5. COVID Cycle',
  '6. Post-COVID / Latest'
];

const COLORS = {
  navy: '#1B2A4A', red: '#C0392B', blue: '#2E75B6', gold: '#D4A017',
  green: '#2E7D32', gray: '#AAAAAA', purple: '#7B5EA7'
};

/* ---------- IMF-STYLE CHART HELPERS ---------- */
const NBER_RECESSIONS = [
  ['1990-07-01','1991-03-01'],
  ['2001-03-01','2001-11-01'],
  ['2007-12-01','2009-06-01'],
  ['2020-02-01','2020-04-01']
];

const GRID = '#E6E8EC';
const AXIS = '#9AA3AF';
const RECESSION_FILL = 'rgba(155,160,170,0.13)';
const ZLB_FILL = 'rgba(46,117,182,0.07)';
const ZLB_RANGE = ['2008-12-01','2015-12-01'];

function recessionsInRange(dates) {
  const lo = dates[0], hi = dates[dates.length-1];
  return NBER_RECESSIONS.filter(r=>{
    const start = new Date(r[0]).getTime(), end = new Date(r[1]).getTime();
    const tLo = new Date(lo).getTime(), tHi = new Date(hi).getTime();
    return end >= tLo && start <= tHi;
  }).map(r=>({x0:r[0], x1:r[1]}));
}

function recessionShapes(dates) {
  return recessionsInRange(dates).map(r=>({
    type:'rect', xref:'x', yref:'paper',
    x0:r.x0, x1:r.x1, y0:0, y1:1,
    fillcolor:RECESSION_FILL, line:{width:0}, layer:'below'
  }));
}

function zlbShape(dates) {
  const lo = new Date(dates[0]).getTime(), hi = new Date(dates[dates.length-1]).getTime();
  const z0 = new Date(ZLB_RANGE[0]).getTime(), z1 = new Date(ZLB_RANGE[1]).getTime();
  if(z1 < lo || z0 > hi) return null;
  return {
    type:'rect', xref:'x', yref:'paper',
    x0:ZLB_RANGE[0], x1:ZLB_RANGE[1], y0:0, y1:1,
    fillcolor:ZLB_FILL, line:{width:0}, layer:'below'
  };
}

function baseLayout(dates, opts={}) {
  const shapes = recessionShapes(dates);
  const zlb = zlbShape(dates);
  if(zlb) shapes.push(zlb);
  const legendY = opts.legendY !== undefined ? opts.legendY : -0.2;
  return {
    margin: {t:14,b:44,l:54,r:18},
    paper_bgcolor: '#FFFFFF',
    plot_bgcolor: '#FFFFFF',
    font: {family:"'IBM Plex Sans', sans-serif", color:'#2B3440', size:11},
    xaxis: {
      showgrid:false, zeroline:false,
      showline:true, linecolor:AXIS, mirror:false,
      tickfont:{size:10, color:'#5A6570'},
      tickformat: dates.length>400 ? '%Y' : '%Y'
    },
    yaxis: {
      showgrid:true, gridcolor:GRID, gridwidth:0.6,
      zeroline:false,
      tickfont:{size:10, color:'#5A6570'},
      ...(opts.yaxis||{})
    },
    legend: {
      orientation:'h', y:legendY, x:0.5, xanchor:'center',
      font:{size:9.5, color:'#3A4450'}, bgcolor:'rgba(255,255,255,0)',
      itemclick:false, itemdoubleclick:false
    },
    hovermode:'x unified',
    hoverlabel:{font:{family:"'IBM Plex Sans', sans-serif", size:11, color:'#2B3440'}, bgcolor:'#FFFFFF', bordercolor:'#C9CFD6'},
    shapes: shapes,
    ...(opts.layout||{})
  };
}

function imfLegend(n) {
  return {orientation:'h', y:-0.2, x:0.5, xanchor:'center', font:{size:9.5, color:'#3A4450'}};
}

function fmax(arr) {
  let m = -Infinity;
  for(const v of arr) if(v!=null && !isNaN(v) && v>m) m=v;
  return isFinite(m) ? m : NaN;
}
function fmin(arr) {
  let m = Infinity;
  for(const v of arr) if(v!=null && !isNaN(v) && v<m) m=v;
  return isFinite(m) ? m : NaN;
}

/* ---------- STATE ---------- */
const State = {
  freq: 'Q', // 'Q' or 'M'
  data: { Q: null, M: null },
  active: new Set(['M1','M3','M5','M9']),
  coeffs: { phi_pi: 0.5, phi_y: 0.5, pi_star: 2.0 },
  dateRange: { from: 1994, to: 2025 },
  processed: { Q: null, M: null }
};

/* ---------- MATRIX MATH ---------- */
const Mat = {
  zeros(r, c) { return Array.from({length:r},()=>Array(c).fill(0)); },

  transpose(A) {
    const m=A.length, n=A[0].length, T=this.zeros(n,m);
    for(let i=0;i<m;i++) for(let j=0;j<n;j++) T[j][i]=A[i][j];
    return T;
  },

  multiply(A, B) {
    const m=A.length, n=A[0].length, p=B[0].length, C=this.zeros(m,p);
    for(let i=0;i<m;i++) for(let k=0;k<n;k++) if(A[i][k]!==0)
      for(let j=0;j<p;j++) C[i][j]+=A[i][k]*B[k][j];
    return C;
  },

  invert(A) {
    const n=A.length;
    const aug = A.map((row,i)=>[...row,...Array(n).fill(0).map((_,j)=>j===i?1:0)]);
    for(let col=0;col<n;col++){
      let pivot=col, max=Math.abs(aug[col][col]);
      for(let row=col+1;row<n;row++) if(Math.abs(aug[row][col])>max){ max=Math.abs(aug[row][col]); pivot=row; }
      if(max<1e-12) throw new Error('Singular matrix');
      [aug[col],aug[pivot]]=[aug[pivot],aug[col]];
      const piv=aug[col][col];
      for(let j=0;j<2*n;j++) aug[col][j]/=piv;
      for(let row=0;row<n;row++) if(row!==col){
        const factor=aug[row][col];
        for(let j=0;j<2*n;j++) aug[row][j]-=factor*aug[col][j];
      }
    }
    return aug.map(row=>row.slice(n));
  },

  diag(A) {
    const n=Math.min(A.length,A[0].length);
    return Array.from({length:n},(_,i)=>A[i][i]);
  }
};

/* ---------- STATISTICS ---------- */
const Stat = {
  mean(arr) { return arr.reduce((a,b)=>a+b,0)/arr.length; },
  sd(arr) { const m=this.mean(arr); return Math.sqrt(arr.reduce((a,b)=>a+(b-m)**2,0)/(arr.length-1)); },
  min(arr) { return Math.min(...arr); },
  max(arr) { return Math.max(...arr); },
  corr(x,y) {
    const mx=this.mean(x), my=this.mean(y);
    const num=x.reduce((s,xi,i)=>s+(xi-mx)*(y[i]-my),0);
    const denx=Math.sqrt(x.reduce((s,xi)=>s+(xi-mx)**2,0));
    const deny=Math.sqrt(y.reduce((s,yi)=>s+(yi-my)**2,0));
    return num/(denx*deny);
  },
  normalCDF(x) {
    const a1=0.254829592, a2=-0.284496736, a3=1.421413741, a4=-1.453152027, a5=1.061405429;
    const p=0.3275911, sign=x<0?-1:1, ax=Math.abs(x)/Math.sqrt(2);
    const t=1/(1+p*ax);
    const y=1-(((((a5*t+a4)*t)+a3)*t+a2)*t+a1)*t*Math.exp(-ax*ax);
    return 0.5*(1+sign*y);
  }
};

/* ---------- OLS REGRESSION ---------- */
function ols(y, X_cols, varNames) {
  const n=y.length, k=X_cols.length+1;
  const X = y.map((_,i)=>[1,...X_cols.map(col=>col[i])]);
  const Xt = Mat.transpose(X);
  const XtX = Mat.multiply(Xt, X);
  const XtX_inv = Mat.invert(XtX);
  const Xty = Mat.multiply(Xt, y.map(v=>[v]));
  const beta = Mat.multiply(XtX_inv, Xty).map(r=>r[0]);

  const fitted = X.map(row=>row.reduce((s,xj,j)=>s+xj*beta[j],0));
  const resid = y.map((yi,i)=>yi-fitted[i]);
  const RSS = resid.reduce((s,r)=>s+r*r,0);
  const TSS = y.reduce((s,yi)=>s+(yi-Stat.mean(y))**2,0);
  const R2 = 1-RSS/TSS;
  const adjR2 = 1-(RSS/(n-k))/(TSS/(n-1));
  const sigma2 = RSS/(n-k);
  const varBeta = XtX_inv.map(row=>row.map(v=>v*sigma2));
  const SE = Mat.diag(varBeta).map(v=>Math.sqrt(Math.max(v,0)));
  const tStats = beta.map((b,i)=>b/SE[i]);
  const pVals = tStats.map(t=>2*(1-Stat.normalCDF(Math.abs(t))));

  return {
    n, k, beta, SE, tStats, pVals, R2, adjR2, RSS, TSS,
    fitted, resid, varNames: ['(Intercept)', ...varNames]
  };
}

/* ---------- EXCEL / DATA PARSING ---------- */
function excelDateToJSDate(serial) {
  const epoch = new Date(1899,11,30);
  return new Date(epoch.getTime()+serial*86400000);
}

function normalizeColName(name) {
  return String(name).toLowerCase().replace(/\s+/g,'_').replace(/[^a-z0-9_]/g,'').trim();
}

function parseSheet(workbook, sheetName) {
  const sheet = workbook.Sheets[sheetName] || workbook.Sheets[workbook.SheetNames[0]];
  const json = XLSX.utils.sheet_to_json(sheet, {header:1, raw:false});
  if(!json.length) return [];
  const headers = json[0].map(normalizeColName);
  const errRe = /^(#N\/A|#VALUE!|#REF!|#NAME\?|#NULL!|N\/A|NA|NaN)$/i;
  return json.slice(1).map(row=>{
    const obj={};
    headers.forEach((h,i)=>{
      let v=row[i];
      if(h==='date') {
        if(typeof v==='number') v=excelDateToJSDate(v);
        else v=new Date(v);
      } else if(typeof v==='string') {
        if(errRe.test(v.trim())) { v=null; }
        else {
          v=v.replace(/,/g,'');
          const n=parseFloat(v);
          if(!isNaN(n) && v.trim()!=='') v=n;
        }
      }
      obj[h]=v;
    });
    return obj;
  }).filter(r=>r.date && !isNaN(r.date.getTime()));
}

/* ---------- TAYLOR RULE COMPUTATION ---------- */
function computeTaylor(data, freq) {
  const out = data.map(r=>({...r}));
  const models = freq==='Q' ? ['M1','M2','M3','M4','M5','M6','M7','M8','M9','M10'] : ['M3','M4','M5','M6','M7','M8','M9','M10'];

  models.forEach(key=>{
    const def = MODEL_DEFS[key];
    const inflCol = freq==='Q' ? def.q_infl : def.m_infl;
    const gapCol  = freq==='Q' ? def.q_gap  : def.m_gap;
    const c = State.coeffs;

    out.forEach(r=>{
      const pi = r[inflCol];
      const gap = gapCol ? r[gapCol] : null;
      const rstar = r.rstar_us;
      const ffr = r.ffr_us;

      if(pi==null || (gapCol && gap==null) || rstar==null || ffr==null) {
        r['taylor_'+key] = NaN;
        r['pgap_'+key] = NaN;
        return;
      }

      const gap_pi = pi - c.pi_star;
      const taylor = rstar + pi + c.phi_pi * gap_pi + c.phi_y * gap;
      r['taylor_'+key] = taylor;
      r['pgap_'+key] = ffr - taylor;
    });
  });

  // Regime classification -- FIXED: use year+month comparison
  out.forEach(r=>{
    const y = r.date.getFullYear();
    const m = r.date.getMonth();
    const ym = y + m/12;
    if(ym < 2001) r.regime='1. Great Moderation';
    else if(ym < 2008) r.regime='2. Pre-GFC Deviation';
    else if(ym < 2015) r.regime='3. GFC & ZLB';
    else if(ym < 2020) r.regime='4. Normalization';
    else if(ym < 2025) r.regime='5. COVID Cycle';
    else r.regime='6. Post-COVID / Latest';
  });

  return out.filter(r=>{
    const yr = r.date.getFullYear();
    return yr>=State.dateRange.from && yr<=State.dateRange.to;
  });
}

/* ---------- REGRESSIONS ---------- */
function runRegressions(data, freq) {
  const models = freq==='Q' ? ['M1','M2','M3','M4','M5','M6','M7','M8','M9','M10'] : ['M3','M4','M5','M6','M7','M8','M9','M10'];
  const results = {};

  models.forEach(key=>{
    const def = MODEL_DEFS[key];
    const inflCol = freq==='Q' ? def.q_infl : def.m_infl;
    const gapCol  = freq==='Q' ? def.q_gap  : def.m_gap;

    const subset = data.filter(r=>
      r.ffr_us!=null && r.rstar_us!=null && r[inflCol]!=null && (!gapCol || r[gapCol]!=null)
    );
    if(subset.length < 10) { results[key]=null; return; }

    const y = subset.map(r=>r.ffr_us);
    const X = [subset.map(r=>r.rstar_us), subset.map(r=>r[inflCol])];
    const names = ['rstar_us', inflCol];
    if(gapCol) { X.push(subset.map(r=>r[gapCol])); names.push(gapCol); }

    try {
      results[key] = ols(y, X, names);
      results[key].subset = subset;
    } catch(e) {
      results[key] = null;
    }
  });

  return results;
}

/* ---------- UI BUILDERS ---------- */
function buildModelList() {
  const container = document.getElementById('modelList');
  const models = State.freq==='Q'
    ? ['M1','M2','M3','M4','M5','M6','M7','M8','M9','M10']
    : ['M3','M4','M5','M6','M7','M8','M9','M10'];

  container.innerHTML = models.map(key=>{
    const def = MODEL_DEFS[key];
    const checked = State.active.has(key) ? 'checked' : '';
    const badgeClass = def.orient==='Backward' ? 'badge-back' : 'badge-fwd';
    return `
      <div class="model-item" onclick="toggleModel('${key}')">
        <input type="checkbox" ${checked} onclick="event.stopPropagation();toggleModel('${key}')">
        <div class="model-color" style="background:${def.color}"></div>
        <div class="model-label">${def.label}</div>
        <div class="model-badge ${badgeClass}">${def.orient}</div>
      </div>
    `;
  }).join('');
}

function toggleModel(key) {
  if(State.active.has(key)) State.active.delete(key);
  else State.active.add(key);
  buildModelList();
  refreshAll();
}

function updateEquation() {
  const c = State.coeffs;
  const html = `i_t = r_t^* + \\pi_t + ${c.phi_pi.toFixed(2)}(\\pi_t - ${c.pi_star.toFixed(1)}\\%) + ${c.phi_y.toFixed(2)} \\cdot \\text{Gap}_t`;
  const box = document.getElementById('equationBox');
  if(window.katex) {
    katex.render(html, box, {throwOnError:false, displayMode:true});
  } else {
    box.textContent = `i_t = r*_t + π_t + ${c.phi_pi.toFixed(2)}(π_t - ${c.pi_star.toFixed(1)}%) + ${c.phi_y.toFixed(2)} · Gap_t`;
  }
}

/* ---------- CHARTS ---------- */
function renderMainChart(proc) {
  const models = Array.from(State.active).filter(k=>proc[0]['taylor_'+k]!=null);
  if(!models.length) { Plotly.purge('chartMain'); return; }

  const dates = proc.map(r=>r.date);
  const traces = [];

  // Prescription band: min–max range across selected models
  const hi = dates.map((_,i)=>fmax(models.map(k=>proc[i]['taylor_'+k])));
  const lo = dates.map((_,i)=>fmin(models.map(k=>proc[i]['taylor_'+k])));
  traces.push({
    x: dates.concat(dates.slice().reverse()),
    y: hi.concat(lo.slice().reverse()),
    fill: 'toself', mode: 'lines', line: {width:0},
    fillcolor: 'rgba(27,42,74,0.07)',
    hoverinfo: 'skip', showlegend: false, name: 'Range'
  });

  traces.push({
    x: dates, y: proc.map(r=>r.ffr_us),
    mode: 'lines', name: 'Effective Fed Funds Rate',
    line: {color: COLORS.navy, width: 2.2},
    hovertemplate: '<b>%{y:.2f}%</b> — Actual FFR<extra></extra>'
  });

  models.forEach(key=>{
    const def = MODEL_DEFS[key];
    traces.push({
      x: dates, y: proc.map(r=>r['taylor_'+key]),
      mode: 'lines', name: def.label,
      line: {color: def.color, width: 1.1, dash: def.orient==='Forward' ? 'dash' : 'dot'},
      hovertemplate: `<b>%{y:.2f}%</b> — ${def.label}<extra></extra>`
    });
  });

  const layout = baseLayout(dates, {
    yaxis: {title:'Percent', ticksuffix:'%'},
    layout: {
      hovermode:'x unified',
      legend: imfLegend(models.length+1)
    }
  });

  Plotly.newPlot('chartMain', traces, layout, {responsive:true, displayModeBar:false});
}

function renderGapChart(proc) {
  const models = Array.from(State.active).filter(k=>proc[0]['pgap_'+k]!=null);
  if(!models.length) { Plotly.purge('chartGaps'); return; }

  const dates = proc.map(r=>r.date);
  const traces = [];

  // Consensus band for selected models
  const hi = dates.map((_,i)=>fmax(models.map(k=>proc[i]['pgap_'+k])));
  const lo = dates.map((_,i)=>fmin(models.map(k=>proc[i]['pgap_'+k])));
  traces.push({
    x: dates.concat(dates.slice().reverse()),
    y: hi.concat(lo.slice().reverse()),
    fill: 'toself', mode: 'lines', line: {width:0},
    fillcolor: 'rgba(212,160,23,0.08)',
    hoverinfo: 'skip', showlegend: false, name: 'Model range'
  });

  traces.push({
    x: dates, y: proc.map(r=>Stat.mean(models.map(k=>r['pgap_'+k]).filter(v=>!isNaN(v)))),
    mode: 'lines', name: 'Mean policy gap',
    line: {color: COLORS.navy, width: 2},
    hovertemplate: '<b>%{y:.2f} pp</b> — Mean gap<extra></extra>'
  });

  models.forEach(key=>{
    const def = MODEL_DEFS[key];
    traces.push({
      x: dates, y: proc.map(r=>r['pgap_'+key]),
      mode: 'lines', name: def.label,
      line: {color: def.color, width: 1, dash: def.orient==='Forward' ? 'dash' : 'dot'},
      hovertemplate: `<b>%{y:.2f} pp</b> — ${def.label}<extra></extra>`
    });
  });

  const layout = baseLayout(dates, {
    yaxis: {title:'Policy gap (percentage points)', ticksuffix:' pp'},
    layout: {
      hovermode:'x unified',
      legend: imfLegend(models.length+1),
      shapes: [
        ...recessionShapes(dates),
        {type:'line', xref:'paper', y0:2, y1:2, yref:'y', x0:0, x1:1, line:{color:AXIS, width:0.8, dash:'dash'}},
        {type:'line', xref:'paper', y0:-2, y1:-2, yref:'y', x0:0, x1:1, line:{color:AXIS, width:0.8, dash:'dash'}},
        {type:'line', xref:'paper', y0:0, y1:0, yref:'y', x0:0, x1:1, line:{color:COLORS.navy, width:1.2}},
        {type:'rect', xref:'paper', yref:'y', x0:0, x1:1, y0:-2, y1:2,
         fillcolor:'rgba(46,125,50,0.05)', line:{width:0}, layer:'below'}
      ]
    }
  });

  Plotly.newPlot('chartGaps', traces, layout, {responsive:true, displayModeBar:false});
}

function renderDistChart(proc) {
  const models = Array.from(State.active).filter(k=>proc[0]['pgap_'+k]!=null);
  if(!models.length) { Plotly.purge('chartDist'); return; }

  const traces = models.map(key=>{
    const def = MODEL_DEFS[key];
    const gaps = proc.map(r=>r['pgap_'+key]).filter(v=>!isNaN(v));
    return {
      x: gaps, type: 'histogram', name: def.label,
      opacity: 0.55, marker: {color: def.color, line: {width:0}},
      histnorm: 'probability density',
      nbinsx: 25,
      hovertemplate: `${def.label}<br>Gap: %{x:.2f}<br>Density: %{y:.3f}<extra></extra>`
    };
  });

  const layout = {
    margin: {t:14,b:44,l:54,r:18},
    paper_bgcolor: '#FFFFFF',
    plot_bgcolor: '#FFFFFF',
    font: {family:"'IBM Plex Sans', sans-serif", color:'#2B3440', size:11},
    xaxis: {title:'Policy gap (percentage points)', showgrid:false, zeroline:false,
      showline:true, linecolor:AXIS, tickfont:{size:10, color:'#5A6570'}},
    yaxis: {title:'Density', showgrid:true, gridcolor:GRID, gridwidth:0.6,
      zeroline:false, tickfont:{size:10, color:'#5A6570'}},
    barmode: 'overlay',
    legend: imfLegend(models.length),
    hovermode:'x unified',
    hoverlabel:{font:{family:"'IBM Plex Sans', sans-serif", size:11, color:'#2B3440'}, bgcolor:'#FFFFFF', bordercolor:'#C9CFD6'},
    shapes: [
      {type:'line', x0:0, x1:0, y0:0, y1:1, line:{color:COLORS.navy, width:1.5, dash:'dash'}, yref:'paper'}
    ]
  };

  Plotly.newPlot('chartDist', traces, layout, {responsive:true, displayModeBar:false});
}

function renderRegimeChart(proc) {
  const models = Array.from(State.active).filter(k=>proc[0]['pgap_'+k]!=null);
  if(!models.length) { Plotly.purge('chartRegimes'); return; }

  const regimes = [...new Set(proc.map(r=>r.regime))].sort();
  const z = regimes.map(reg=>models.map(key=>{
    const gaps = proc.filter(r=>r.regime===reg).map(r=>r['pgap_'+key]).filter(v=>!isNaN(v));
    return gaps.length ? Stat.mean(gaps) : null;
  }));

  const trace = {
    x: models.map(k=>MODEL_DEFS[k].label),
    y: regimes,
    z: z,
    type: 'heatmap',
    colorscale: [
      [0.0, '#7B1F1F'],
      [0.25, '#D64541'],
      [0.5, '#FFFFFF'],
      [0.75, '#3A6EA5'],
      [1.0, '#1B3B6F']
    ],
    zmid: 0,
    hovertemplate: '%{y}<br>%{x}<br>Mean Gap: %{z:.2f}pp<extra></extra>',
    text: z.map(row=>row.map(v=>v!=null?v.toFixed(2):'')),
    texttemplate: '%{text}',
    textfont: {size:10, color:'#2B3440'}
  };

  const layout = {
    margin: {t:14,b:120,l:180,r:20},
    xaxis: {title: '', tickangle: -35, tickfont:{size:9, color:'#5A6570'}, showgrid:false},
    yaxis: {title: '', tickfont:{size:10, color:'#5A6570'}},
    paper_bgcolor: '#fff', plot_bgcolor: '#fff',
    font: {family:"'IBM Plex Sans', sans-serif", color:'#2B3440'}
  };

  Plotly.newPlot('chartRegimes', [trace], layout, {responsive:true, displayModeBar:false});
}

function renderCorrChart(proc) {
  const models = Array.from(State.active).filter(k=>proc[0]['pgap_'+k]!=null);
  if(models.length<2) { Plotly.purge('chartCorr'); return; }

  const n = models.length;
  const corr = Mat.zeros(n,n);
  for(let i=0;i<n;i++){
    for(let j=0;j<n;j++){
      const paired = proc.map((r,idx)=>({
        i: r['pgap_'+models[i]], j: r['pgap_'+models[j]]
      })).filter(p=>!isNaN(p.i) && !isNaN(p.j));
      corr[i][j] = paired.length>1 ? Stat.corr(paired.map(p=>p.i), paired.map(p=>p.j)) : 0;
    }
  }

  const trace = {
    x: models.map(k=>MODEL_DEFS[k].label),
    y: models.map(k=>MODEL_DEFS[k].label),
    z: corr,
    type: 'heatmap',
    colorscale: [
      [0.0, '#1B3B6F'],
      [0.5, '#FFFFFF'],
      [1.0, '#7B1F1F']
    ],
    zmin: -1, zmax: 1,
    hovertemplate: '%{y} vs %{x}<br>Corr: %{z:.3f}<extra></extra>',
    text: corr.map(row=>row.map(v=>v.toFixed(2))),
    texttemplate: '%{text}',
    textfont: {size:10, color:'#2B3440'}
  };

  const layout = {
    margin: {t:14,b:140,l:140,r:20},
    xaxis: {title: '', tickangle: -45, tickfont:{size:9, color:'#5A6570'}},
    yaxis: {title: '', tickfont:{size:9, color:'#5A6570'}},
    paper_bgcolor: '#fff', plot_bgcolor: '#fff',
    font: {family:"'IBM Plex Sans', sans-serif", color:'#2B3440'}
  };

  Plotly.newPlot('chartCorr', [trace], layout, {responsive:true, displayModeBar:false});
}

function renderRollingChart(proc) {
  const models = Array.from(State.active).filter(k=>proc[0]['pgap_'+k]!=null);
  if(!models.length) { Plotly.purge('chartRolling'); return; }

  const windowSize = State.freq==='Q' ? 20 : 60;
  const traces = [];

  models.forEach(key=>{
    const def = MODEL_DEFS[key];
    const inflCol = State.freq==='Q' ? def.q_infl : def.m_infl;
    const gapCol  = State.freq==='Q' ? def.q_gap  : def.m_gap;

    const valid = proc.filter(r=>
      r.ffr_us!=null && r.rstar_us!=null && r[inflCol]!=null && (!gapCol || r[gapCol]!=null)
    );
    if(valid.length < windowSize+5) return;

    const betas = [];
    const dates = [];
    for(let i=windowSize-1;i<valid.length;i++){
      const win = valid.slice(i-windowSize+1, i+1);
      const y = win.map(r=>r.ffr_us);
      const X = [win.map(r=>r.rstar_us), win.map(r=>r[inflCol])];
      if(gapCol) X.push(win.map(r=>r[gapCol]));
      try {
        const fit = ols(y, X, []);
        betas.push(fit.beta[2]);
        dates.push(win[win.length-1].date);
      } catch(e) {}
    }

    if(betas.length){
      traces.push({
        x: dates, y: betas,
        mode: 'lines', name: def.label,
        line: {color: def.color, width: 1.3},
        hovertemplate: `<b>${def.label}</b><br>βπ: %{y:.3f}<extra></extra>`
      });
    }
  });

  if(!traces.length) { Plotly.purge('chartRolling'); return; }

  const dates = traces[0].x;
  const layout = baseLayout(dates, {
    yaxis: {title:'βπ (inflation response)', ticksuffix:''},
    layout: {
      hovermode:'x unified',
      legend: imfLegend(traces.length),
      shapes: [
        ...recessionShapes(dates),
        {type:'line', x0:dates[0], x1:dates[dates.length-1], y0:1, y1:1, line:{color:COLORS.green, width:1.5, dash:'dash'}},
        {type:'line', x0:dates[0], x1:dates[dates.length-1], y0:1.5, y1:1.5, line:{color:COLORS.red, width:1, dash:'dot'}}
      ],
      annotations: [
        {x:dates[Math.floor(dates.length*0.95)], y:1.05, text:'Taylor Principle (1.0)', showarrow:false, font:{size:9,color:COLORS.green}, xref:'x', yref:'y'},
        {x:dates[Math.floor(dates.length*0.95)], y:1.55, text:'Taylor coeff (1.5)', showarrow:false, font:{size:9,color:COLORS.red}, xref:'x', yref:'y'}
      ]
    }
  });

  Plotly.newPlot('chartRolling', traces, layout, {responsive:true, displayModeBar:false});
}

/* ---------- RIGHT PANEL ---------- */
function updateRightPanel(proc, regs) {
  const models = Array.from(State.active).filter(k=>proc[0] && proc[0]['pgap_'+k]!=null);

  const gaps = models.map(key=>{
    const vals = proc.map(r=>r['pgap_'+key]).filter(v=>!isNaN(v));
    return {key, mean: Stat.mean(vals), sd: Stat.sd(vals), min: Stat.min(vals), max: Stat.max(vals), n: vals.length};
  });
  const mostAccom = gaps.reduce((a,b)=>a.mean<b.mean?a:b, gaps[0]);
  const mostRestrict = gaps.reduce((a,b)=>a.mean>b.mean?a:b, gaps[0]);

  document.getElementById('insightBox').innerHTML = `
    <strong>${State.freq==='Q'?'Quarterly':'Monthly'} Analysis</strong> &mdash;
    Across ${gaps[0]?.n||0} observations,
    <strong style="color:${COLORS.red}">${MODEL_DEFS[mostAccom.key].label.split(':')[0]}</strong>
    shows the most accommodative stance on average (gap = ${mostAccom.mean.toFixed(2)}pp),
    while <strong style="color:${COLORS.blue}">${MODEL_DEFS[mostRestrict.key].label.split(':')[0]}</strong>
    is most restrictive (gap = ${mostRestrict.mean.toFixed(2)}pp).
    The ±2pp threshold is exceeded ${gaps.reduce((s,g)=>s+(Math.abs(g.mean)>2?1:0),0)} of ${models.length} selected models.
  `;

  const scorecard = document.getElementById('scorecard');
  const best = gaps.reduce((a,b)=>a.sd<b.sd?a:b, gaps[0]);
  scorecard.innerHTML = `
    <div class="score-item"><div class="value">${models.length}</div><div class="label">Models Active</div></div>
    <div class="score-item"><div class="value">${gaps[0]?.n||0}</div><div class="label">Observations</div></div>
    <div class="score-item"><div class="value">${best.sd.toFixed(2)}</div><div class="label">Lowest Gap SD</div></div>
    <div class="score-item"><div class="value">${best.mean>0?'R':'A'}</div><div class="label">Best: ${MODEL_DEFS[best.key].label.split(':')[0]}</div></div>
  `;

  const regDiv = document.getElementById('regResults');
  let regHtml = '<table class="reg-table"><thead><tr><th>Model</th><th>βπ</th><th>βy</th><th>R²</th><th>n</th></tr></thead><tbody>';

  models.forEach(key=>{
    const r = regs[key];
    if(!r) {
      regHtml += `<tr><td>${MODEL_DEFS[key].label.split(':')[0]}</td><td colspan="4" style="color:#999">Insufficient data</td></tr>`;
      return;
    }
    const bpi = r.beta[2].toFixed(3);
    const by = r.beta.length>3 ? r.beta[3].toFixed(3) : '—';
    const r2 = r.R2.toFixed(3);
    const sig = r.pVals[2]<0.01 ? '<span class="star">***</span>' : r.pVals[2]<0.05 ? '<span class="star">**</span>' : r.pVals[2]<0.1 ? '<span class="star">*</span>' : '';
    regHtml += `<tr><td>${MODEL_DEFS[key].label.split(':')[0]}</td><td class="coef">${bpi}${sig}</td><td class="coef">${by}</td><td class="coef">${r2}</td><td>${r.n}</td></tr>`;
  });
  regHtml += '</tbody></table>';
  regDiv.innerHTML = regHtml;

  const validRegs = models.map(k=>regs[k]).filter(Boolean);
  if(validRegs.length){
    const bestReg = validRegs.reduce((a,b)=>a.R2>b.R2?a:b);
    const bestKey = models.find(k=>regs[k]===bestReg);
    document.getElementById('bestModel').innerHTML = `
      <strong style="color:${MODEL_DEFS[bestKey].color}">${MODEL_DEFS[bestKey].label}</strong>
      achieves the highest in-sample fit with R² = <strong>${bestReg.R2.toFixed(3)}</strong>
      (adj. R² = ${bestReg.adjR2.toFixed(3)}).<br><br>
      Inflation response βπ = ${bestReg.beta[2].toFixed(3)}${bestReg.pVals[2]<0.01?' ***':bestReg.pVals[2]<0.05?' **':bestReg.pVals[2]<0.1?' *':''},
      ${bestReg.beta[2]>1?'satisfying':'violating'} the Taylor Principle.
      Sample: n = ${bestReg.n} observations.
    `;
  }
}

/* ---------- REFRESH ---------- */
function refreshAll() {
  const proc = State.processed[State.freq];
  if(!proc || !proc.length) return;

  const regs = runRegressions(proc, State.freq);

  renderMainChart(proc);
  renderGapChart(proc);
  renderDistChart(proc);
  renderRegimeChart(proc);
  renderCorrChart(proc);
  renderRollingChart(proc);
  updateRightPanel(proc, regs);
  updateEquation();
}

/* ---------- DATA LOADING ---------- */
function setDataBadge(state, text) {
  const badge = document.getElementById('dataStatus');
  const parent = badge && badge.parentElement;
  if(!parent) return;
  parent.classList.remove('loading','ok','err');
  if(state) parent.classList.add(state);
  badge.textContent = text;
}

function processLoadedData() {
  ['Q','M'].forEach(freq=>{
    const raw = State.data[freq];
    if(!raw || !raw.length) return;
    State.processed[freq] = computeTaylor(raw, freq);
  });

  const qOk = State.processed.Q && State.processed.Q.length;
  const mOk = State.processed.M && State.processed.M.length;

  if(!qOk && !mOk) {
    setDataBadge('err', 'No data found in data/ folder');
    return;
  }

  document.getElementById('emptyState').style.display = 'none';
  document.getElementById('contentArea').style.display = 'block';
  document.getElementById('rightEmpty').style.display = 'none';
  document.getElementById('rightContent').style.display = 'block';

  if(!State.processed[State.freq] && State.processed.Q) State.freq = 'Q';

  buildModelList();
  refreshAll();

  const labels = [];
  if(qOk) labels.push('Quarterly');
  if(mOk) labels.push('Monthly');
  setDataBadge('ok', `Loaded: ${labels.join(' + ')}`);
}

async function tryAutoLoad() {
  const files = [
    {path:'data/taylor_data_quarterly_adjusted.xlsx', freq:'Q'},
    {path:'data/taylor_data_monthly_adjusted.xlsx', freq:'M'}
  ];

  for(const {path, freq} of files){
    try {
      const resp = await fetch(path);
      if(!resp.ok) continue;
      const buf = await resp.arrayBuffer();
      const workbook = XLSX.read(new Uint8Array(buf), {type:'array'});
      State.data[freq] = parseSheet(workbook);
    } catch(e) { /* ignore */ }
  }

  processLoadedData();
}

/* ---------- EVENTS ---------- */
function initEvents() {
  document.getElementById('btnQuarterly').addEventListener('click', ()=>{
    State.freq='Q';
    document.getElementById('btnQuarterly').classList.add('active');
    document.getElementById('btnMonthly').classList.remove('active');
    buildModelList();
    refreshAll();
  });
  document.getElementById('btnMonthly').addEventListener('click', ()=>{
    State.freq='M';
    document.getElementById('btnMonthly').classList.add('active');
    document.getElementById('btnQuarterly').classList.remove('active');
    buildModelList();
    refreshAll();
  });

  const bindSlider = (id, key, fmt)=>{
    const el = document.getElementById(id);
    const disp = document.getElementById(id.replace('slider', 'val'));
    el.addEventListener('input', ()=>{
      const v = parseFloat(el.value);
      State.coeffs[key] = v;
      if(disp) disp.textContent = fmt==='pct' ? v.toFixed(2)+'%' : v.toFixed(2);
      ['Q','M'].forEach(freq=>{
        if(State.data[freq]) State.processed[freq] = computeTaylor(State.data[freq], freq);
      });
      refreshAll();
    });
  };
  bindSlider('sliderPhiPi', 'phi_pi', 'num');
  bindSlider('sliderPhiY', 'phi_y', 'num');
  bindSlider('sliderPiStar', 'pi_star', 'pct');

  document.getElementById('sliderDateFrom').addEventListener('input', e=>{
    State.dateRange.from = parseInt(e.target.value);
    document.getElementById('valDateFrom').textContent = State.dateRange.from;
    if(State.data.Q) State.processed.Q = computeTaylor(State.data.Q, 'Q');
    if(State.data.M) State.processed.M = computeTaylor(State.data.M, 'M');
    refreshAll();
  });
  document.getElementById('sliderDateTo').addEventListener('input', e=>{
    State.dateRange.to = parseInt(e.target.value);
    document.getElementById('valDateTo').textContent = State.dateRange.to;
    if(State.data.Q) State.processed.Q = computeTaylor(State.data.Q, 'Q');
    if(State.data.M) State.processed.M = computeTaylor(State.data.M, 'M');
    refreshAll();
  });

  document.getElementById('btnReset').addEventListener('click', ()=>{
    State.coeffs = {phi_pi:0.5, phi_y:0.5, pi_star:2.0};
    State.dateRange = {from:1994, to:2025};
    State.active = new Set(['M1','M3','M5','M9']);
    document.getElementById('sliderPhiPi').value=0.5; document.getElementById('valPhiPi').textContent='0.50';
    document.getElementById('sliderPhiY').value=0.5; document.getElementById('valPhiY').textContent='0.50';
    document.getElementById('sliderPiStar').value=2; document.getElementById('valPiStar').textContent='2.00%';
    document.getElementById('sliderDateFrom').value=1994; document.getElementById('valDateFrom').textContent='1994';
    document.getElementById('sliderDateTo').value=2025; document.getElementById('valDateTo').textContent='2025';
    if(State.data.Q) State.processed.Q = computeTaylor(State.data.Q, 'Q');
    if(State.data.M) State.processed.M = computeTaylor(State.data.M, 'M');
    buildModelList(); refreshAll();
  });

  document.getElementById('btnBestModels').addEventListener('click', ()=>{
    State.active = new Set(State.freq==='Q' ? ['M1','M3','M5','M9'] : ['M3','M5','M9']);
    buildModelList(); refreshAll();
  });

  document.querySelectorAll('.tab-btn').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c=>c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-'+btn.dataset.tab).classList.add('active');
      const proc = State.processed[State.freq];
      if(!proc) return;
      if(btn.dataset.tab==='gaps') renderGapChart(proc);
      else if(btn.dataset.tab==='dist') renderDistChart(proc);
      else if(btn.dataset.tab==='regimes') renderRegimeChart(proc);
      else if(btn.dataset.tab==='corr') renderCorrChart(proc);
      else if(btn.dataset.tab==='rolling') renderRollingChart(proc);
    });
  });
}

/* ---------- INIT ---------- */
document.addEventListener('DOMContentLoaded', ()=>{
  initEvents();
  tryAutoLoad();
});
