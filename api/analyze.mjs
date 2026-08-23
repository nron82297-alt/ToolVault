import OpenAI from 'openai';

const send=(res,status,body)=>{res.status(status).setHeader('Content-Type','application/json');res.end(JSON.stringify(body));};

export default async function handler(req,res){
  if(req.method!=='POST') return send(res,405,{error:'Method not allowed'});
  if(!process.env.OPENAI_API_KEY) return send(res,500,{error:'ToolVault is deployed, but its OpenAI API key has not been connected yet.'});
  try{
    const body=req.body||{};
    const images=[body.toolPhoto,body.labelPhoto,body.datePhoto].filter(Boolean);
    if(!images.length) return send(res,400,{error:'Please provide at least one tool photo.'});
    const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY});
    const content=[{type:'input_text',text:`You are ToolVault's tool-identification assistant. Identify the photographed tool as accurately as possible. Read visible brand, model, serial and date-code markings. Do not invent details. Treat a manufacture date as confirmed only when the photo provides evidence. If the date cannot be established, say so and explain what close-up/date code is needed. Return ONLY valid JSON with these keys: name, brand, model, manufacture_date, age, category, serial, date_code, date_code_location, notes, identification_confidence, age_confidence, needs_date_code. Confidence values are integers 0-100. Use empty strings for unknown text fields and false for needs_date_code unless a date-code photo is needed.`}];
    for(const image of images) content.push({type:'input_image',image_url:image});
    const response=await client.responses.create({model:'gpt-5.6-luna',input:[{role:'user',content}]});
    let text=(response.output_text||'').trim().replace(/^```json\s*/i,'').replace(/```$/,'').trim();
    const data=JSON.parse(text);
    return send(res,200,data);
  }catch(err){return send(res,500,{error:err?.message||'Analysis failed'});}
}
