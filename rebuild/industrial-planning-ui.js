import { analyzeIndustrialProject,planSvg } from './industrial-planning.js';
const example={
  "schema": "CUBIKEITOR-INDUSTRIAL-1",
  "modules": [
    {
      "id": "M1",
      "x": 0,
      "z": 0,
      "length": 6000,
      "width": 2600,
      "height": 2800,
      "rotation": 0
    },
    {
      "id": "M2",
      "x": 0,
      "z": 2600,
      "length": 6000,
      "width": 2600,
      "height": 2800,
      "rotation": 0
    }
  ],
  "walls": [
    {
      "id": "T1",
      "length": 2440,
      "height": 2400,
      "spacing": 400,
      "trackThickness": 1
    }
  ],
  "stockLengths": {
    "montante": 6000,
    "canal": 6000
  },
  "kerf": 3,
  "sanitary": [
    {
      "id": "AF1",
      "kind": "cold",
      "diameter": 20,
      "points": [
        [
          200,
          900,
          200
        ],
        [
          1800,
          900,
          200
        ],
        [
          1800,
          900,
          1000
        ]
      ]
    }
  ],
  "obstacles": [
    {
      "id": "perfil1",
      "min": [
        900,
        800,
        150
      ],
      "max": [
        1000,
        1000,
        250
      ]
    }
  ],
  "budget": [
    {
      "id": "PERFILES",
      "qty": 1,
      "unitPrice": null
    },
    {
      "id": "MANO_OBRA",
      "qty": 8,
      "unitPrice": null
    }
  ],
  "financial": {
    "overheadPct": 10,
    "marginPct": 25,
    "vatPct": 19
  },
  "tasks": [
    {
      "id": "diseno",
      "days": 2
    },
    {
      "id": "compras",
      "days": 3,
      "after": [
        "diseno"
      ]
    },
    {
      "id": "fabricacion",
      "days": 5,
      "after": [
        "compras"
      ]
    }
  ]
};
const $=id=>document.getElementById(id);
let snapshot=null,previewUrl=null;
function clear(){snapshot=null;$('metrics').replaceChildren();$('details').textContent='';$('plan').replaceChildren();if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;$('save').disabled=true;$('svg').disabled=true;}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function metric(name,value){const box=document.createElement('div');const b=document.createElement('strong');b.textContent=name;const p=document.createElement('p');p.textContent=String(value);box.append(b,p);$('metrics').append(box);}
const money=n=>n===null?'Pendiente de precios':new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP'}).format(n);
function run(){clear();try{const input=JSON.parse($('input').value),result=analyzeIndustrialProject(input);snapshot={input,result};const {layout,cuts,budget,production,sanitary,interference}=result;metric('Superficie bruta',layout.grossAreaM2.toFixed(2)+' m²');metric('Contactos entre módulos',layout.sharedContactM2.toFixed(2)+' m²');metric('Solapamientos de módulos',layout.conflicts.length);metric('Barras comerciales',cuts.bins.length);metric('Aprovechamiento', (cuts.utilization*100).toFixed(1)+' %');metric('Longitud de redes',sanitary.routes.reduce((s,r)=>s+r.lengthM,0).toFixed(2)+' m');metric('Interferencias a revisar',interference.length);metric('Presupuesto neto',money(budget.totalNet));metric('Duración estimada',production.totalDays+' días');if(layout.valid&&layout.modules.length){const img=document.createElement('img');img.alt='Planta esquemática de módulos';previewUrl=URL.createObjectURL(new Blob([planSvg(layout)],{type:'image/svg+xml'}));img.src=previewUrl;$('plan').append(img);$('svg').disabled=false;}$('details').textContent=JSON.stringify(result,null,2);$('save').disabled=false;$('status').textContent='Cálculo preliminar generado. Revisar advertencias y partidas sin precio.';}catch(e){clear();$('status').textContent='No se pudo calcular: '+e.message;}}
$('input').addEventListener('input',()=>{clear();$('status').textContent='Cambios pendientes de cálculo.';});
$('run').addEventListener('click',run);$('example').addEventListener('click',()=>{$('input').value=JSON.stringify(example,null,2);run();});
$('file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;clear();try{if(f.size>1000000)throw Error('Archivo demasiado grande');const raw=JSON.parse(await f.text());$('input').value=JSON.stringify(raw.input??raw,null,2);run();}catch(err){$('status').textContent=err.message;}finally{e.target.value='';}});
$('save').addEventListener('click',()=>{if(snapshot)download('cubikeitor-industrial.json',JSON.stringify(snapshot,null,2),'application/json');});
$('svg').addEventListener('click',()=>{if(snapshot&&snapshot.result.layout.valid)download('cubikeitor-planta.svg',planSvg(snapshot.result.layout),'image/svg+xml');});
$('input').value=JSON.stringify(example,null,2);run();
