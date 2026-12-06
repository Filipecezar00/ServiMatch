export const usuariosOnline = new Map<number,Set<string>>(); 

export function adicionarUsuarioOnline(userId:number,socketId:string){
    if(!usuariosOnline.has(userId)){
        usuariosOnline.get(userId)?.add(socketId);
    }
    usuariosOnline.get(userId)?.add(socketId); 
}

export function removerUsuarioOnline(userId:number,socketId:string){
    const sockets = usuariosOnline.get(userId); 
    if(sockets){
        sockets.delete(socketId);
        if(sockets.size===0){
            usuariosOnline.delete(userId);
        }
    }
}

export function isUsuarioOnline(userId:number):boolean{
    return usuariosOnline.has(userId);
}