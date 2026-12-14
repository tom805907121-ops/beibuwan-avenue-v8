// Arc-length driving on the measured street; t is the original OSM sample index fraction.
export function street(points) {
  const arc=[0];
  for(let i=1;i<points.length;i++) arc.push(arc[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  const end=arc.at(-1);
  function at(t){
    const u=Math.max(0,Math.min(1,t))*(arc.length-1), i=Math.min(arc.length-2,Math.floor(u));
    return arc[i]+(arc[i+1]-arc[i])*(u-i);
  }
  function point(m) {
    m=Math.min(end,Math.max(0,m));
    let i=1;
    while (i<arc.length-1 && arc[i]<m) i++;
    const f=(m-arc[i-1])/Math.max(.001,arc[i]-arc[i-1]);
    return points[i-1].map((v,k)=>v+f*(points[i][k]-v));
  }
  function pose(m,lane) {
    const [x,z]=point(m), a=point(m-12), b=point(m+12);
    const h=Math.atan2(a[0]-b[0],a[1]-b[1]);
    return {x:x+Math.cos(h)*lane,z:z-Math.sin(h)*lane,h};
  }
  return {end,at,pose};
}

