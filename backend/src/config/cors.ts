import cors from "cors"

export const allowedOrigins = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",").map((origin)=>origin.trim()) : []; 

export const corsOptions:cors.CorsOptions = {
    origin:(origin,callback)=>{
        if(!origin){
            return callback(null,true); 
        }
        if(allowedOrigins.includes(origin)){
            return callback(null,true);
        }

        const vercel_url = /^https:\/\/servimatch-.*\.vercel\.app$/.test(origin);

        if(vercel_url){
            return callback(null,true); 
        }
        console.error(`Bloqueado pelo 'CORS' - Origem: ${origin}`);
        return callback(new Error("Origem não autorizada pelo CORS")); 
    },
}; 