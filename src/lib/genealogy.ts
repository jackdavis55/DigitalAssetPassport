export function createsCycle(edges:{fromId:string;toId:string}[],fromId:string,toId:string){
  const reachable=new Set([toId]);
  const stack=[toId];
  const neighbours=new Map<string,string[]>();
  for(const edge of edges) neighbours.set(edge.fromId,[...(neighbours.get(edge.fromId)??[]),edge.toId]);
  while(stack.length){
    const node=stack.pop()!;
    if(node===fromId) return true;
    for(const next of neighbours.get(node)??[]) if(!reachable.has(next)){reachable.add(next);stack.push(next);}
  }
  return false;
}
