import { useEffect, useMemo, useState, type FormEvent } from "react";
import { gql, useMutation, useQuery } from "urql";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Box, Button, Card, CardContent, Checkbox, Chip, CircularProgress, Container, Divider, Drawer, FormControlLabel, IconButton, MenuItem, Pagination, Select, Stack, TextField, Typography } from "@mui/material";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import PlaceRoundedIcon from "@mui/icons-material/PlaceRounded";
import GridViewRoundedIcon from "@mui/icons-material/GridViewRounded";
import ViewListRoundedIcon from "@mui/icons-material/ViewListRounded";
import UnifiedMarketHero from "../components/UnifiedMarketHero";
import AdBanner from "../components/AdBanner";
import { listingSpecs, postedAgo, type ListingAttribute } from "../utils/listingDisplay";
import MarketCategoryTiles from "../components/MarketCategoryTiles";
import { CATEGORIES_QUERY } from "../graphql/listing_manage.ts";

const GOLD = "#171717", INK = "#171717", MUTED = "#666666", BORDER = "#E4E4E4";
const LISTINGS_QUERY = gql`query UnifiedListings($filters:ListingsFilterInput,$pagination:PaginationInput){ listingsPage(filters:$filters,pagination:$pagination){ totalCount results { id title price currency city region country isFeatured createdAt viewsCount
category { id slug name }
attributeValues {
  value
  attribute { key label }
}
images { isCover sortOrder imageUrl thumbnailUrl } } } }`;
const INCREMENT_VIEW = gql`mutation IncrementListingView($listingId:ID!){ incrementListingView(listingId:$listingId) }`;
type Sort = "newest" | "price_asc" | "price_desc";
type Image = { isCover?: boolean; sortOrder?: number; imageUrl?: string; thumbnailUrl?: string };
type Listing = { id:string; title:string; price?:number|string; currency?:string; city?:string; region?:string; country?:string; isFeatured?:boolean; createdAt?:string; attributeValues?:ListingAttribute[]; images?:Image[] };
type Category = { id:string; name:string; slug:string };
function mediaUrl(raw?:string) {
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  const env = import.meta.env;
  const base = String(env.VITE_MEDIA_BASE_URL || env.VITE_BACKEND_URL || env.VITE_API_BASE_URL || String(env.VITE_GRAPHQL_URL || "").replace(/\/graphql\/?$/i, "") || "");
  let path = raw.startsWith("/") ? raw : `/${raw}`;
  if (!/^\/(media|uploads|static)\//.test(path)) path = `/media${path}`;
  return base && /^https?:\/\//i.test(base) ? `${base.replace(/\/+$/, "")}${path}` : path;
}
function cover(images?:Image[]) {
  const sorted = [...(images || [])].sort((a,b)=>(a.sortOrder ?? 0)-(b.sortOrder ?? 0));
  const img = sorted.find(x=>x.isCover && (x.imageUrl || x.thumbnailUrl)) || sorted.find(x=>x.imageUrl || x.thumbnailUrl);
  return mediaUrl(img?.imageUrl || img?.thumbnailUrl);
}
function money(value?:number|string,currency="USD") {
  if (value == null) return "Price on request";
  const n=Number(value); if (!Number.isFinite(n)) return String(value);
  try { return new Intl.NumberFormat(undefined,{style:"currency",currency}).format(n); } catch { return `${currency} ${n.toLocaleString()}`; }
}
export default function ListingsPage() {
  const navigate=useNavigate();
  const [sp,setSp]=useSearchParams();
  const [drawerOpen,setDrawerOpen]=useState(false);
  const [searchInput,setSearchInput]=useState(sp.get("q") || "");
  const [layout,setLayout]=useState<"grid"|"list">("grid");
  const q=sp.get("q")||"", category=sp.get("category")||"", priceMin=sp.get("priceMin")||"", priceMax=sp.get("priceMax")||"";
  const featuredOnly=sp.get("featuredOnly")==="1";
  const sort:Sort = (["newest","price_asc","price_desc"].includes(sp.get("sort")||"" ) ? sp.get("sort") : "newest") as Sort;
  const page=Math.max(1,Number(sp.get("page")||"1")||1), limit=12;
  useEffect(()=>setSearchInput(q),[q]);
  function update(next:Record<string,string|number|boolean|null>) {
    const params=new URLSearchParams(sp);
    for (const [key,val] of Object.entries(next)) {
      if (val==null || val==="" || val===false || val===0) params.delete(key);
      else params.set(key,String(val));
    }
    setSp(params,{replace:true});
  }
  const filters=useMemo(()=>{
    const f:Record<string,unknown>={};
    if(q.trim())f.q=q.trim();
    if(category)f.categorySlug=category;
    if(featuredOnly)f.featuredOnly=true;
    if(priceMin)f.priceMin=Number(priceMin);
    if(priceMax)f.priceMax=Number(priceMax);
    return f;
  },[q,category,featuredOnly,priceMin,priceMax]);
  const [{data,fetching,error}]=useQuery({query:LISTINGS_QUERY,variables:{filters,pagination:{limit,offset:(page-1)*limit}},requestPolicy:"cache-and-network"});
  const [{data:categoryData}]=useQuery({query:CATEGORIES_QUERY});
  const [,incrementView]=useMutation(INCREMENT_VIEW);
  const categories:Category[]=categoryData?.categories||[];
  const total=Number(data?.listingsPage?.totalCount||0);
  const items=useMemo(()=>{
    const arr:Listing[]=[...(data?.listingsPage?.results||[])];
    if(sort==="price_asc")arr.sort((a,b)=>Number(a.price||0)-Number(b.price||0));
    if(sort==="price_desc")arr.sort((a,b)=>Number(b.price||0)-Number(a.price||0));
    if(sort==="newest")arr.sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||"")));
    return arr;
  },[data,sort]);
  function search(e:FormEvent<HTMLFormElement>){e.preventDefault();update({q:searchInput.trim(),page:1});}
  function openListing(id:string){incrementView({listingId:id}).catch(()=>{});navigate(`/listing/${id}`);}
  const filterControls=(
    <Stack spacing={2.5} sx={{p:2.5}}>
      <Stack direction="row" alignItems="center" justifyContent="space-between"><Typography sx={{fontWeight:900,color:INK}}>Filter listings</Typography><Button size="small" onClick={()=>{setSp(new URLSearchParams(),{replace:true});setSearchInput("");}}>Clear all</Button></Stack>
      <Divider />
      <Box><Typography sx={{fontWeight:800,color:INK,mb:1.5,fontSize:14}}>Categories</Typography><Stack spacing={.3}>
        <Button size="small" onClick={()=>update({category:"",page:1})} sx={{justifyContent:"flex-start",color:!category?GOLD:MUTED,fontWeight:!category?800:500}}>All categories</Button>
        {categories.map(c=><Button key={c.id} size="small" onClick={()=>update({category:c.slug,page:1})} sx={{justifyContent:"flex-start",color:category===c.slug?GOLD:MUTED,fontWeight:category===c.slug?800:500,textTransform:"none"}}>{c.name}</Button>)}
      </Stack></Box>
      <Divider />
      <Box><Typography sx={{fontWeight:800,color:INK,mb:1.5,fontSize:14}}>Price range</Typography><Stack direction="row" spacing={1}><TextField size="small" label="Min" type="number" inputProps={{min:0}} value={priceMin} onChange={e=>update({priceMin:e.target.value,page:1})}/><TextField size="small" label="Max" type="number" inputProps={{min:0}} value={priceMax} onChange={e=>update({priceMax:e.target.value,page:1})}/></Stack></Box>
      <Divider />
      <FormControlLabel control={<Checkbox checked={featuredOnly} onChange={e=>update({featuredOnly:e.target.checked?"1":"",page:1})} sx={{color:GOLD,"&.Mui-checked":{color:GOLD}}}/>} label="Featured listings only" sx={{"& .MuiTypography-root":{fontSize:14,color:INK}}}/>
      <Typography sx={{color:MUTED,fontSize:12,lineHeight:1.5}}>Additional vehicle-specific filters will appear once supported by the listing API.</Typography>
    </Stack>
  );
  return <Box sx={{bgcolor:"#F8F9FB",minHeight:"100vh",pb:6}}>
    <UnifiedMarketHero compact title="Explore the Marketplace" subtitle="Discover real listings, compare opportunities and connect directly with sellers." query={searchInput} onQueryChange={setSearchInput} onSearch={search} imageUrls={items.map((item) => cover(item.images)).filter(Boolean)}/>
    <Container maxWidth="lg" sx={{pt:3}}>
      <Box sx={{ mb: 3 }}><Typography sx={{ fontWeight: 900, fontSize: { xs: 19, md: 24 }, mb: 1.5, color: INK }}>Explore categories</Typography><MarketCategoryTiles categories={categories} /></Box>
      <Box sx={{bgcolor:"white",border:`1px solid ${BORDER}`,borderRadius:2,p:2,mb:3,display:"flex",flexWrap:"wrap",gap:1.5,alignItems:"center"}}>
        <TextField select size="small" label="Category" value={category} onChange={e=>update({category:e.target.value,page:1})} sx={{minWidth:155}}><MenuItem value="">All categories</MenuItem>{categories.map(c=><MenuItem key={c.id} value={c.slug}>{c.name}</MenuItem>)}</TextField>
        <TextField size="small" label="Min price" type="number" value={priceMin} onChange={e=>update({priceMin:e.target.value,page:1})} sx={{width:125}}/>
        <TextField size="small" label="Max price" type="number" value={priceMax} onChange={e=>update({priceMax:e.target.value,page:1})} sx={{width:125}}/>
        <Button variant="outlined" startIcon={<TuneRoundedIcon/>} onClick={()=>setDrawerOpen(true)} sx={{display:{xs:"inline-flex",md:"none"},borderColor:GOLD,color:GOLD}}>All filters</Button>
        <Button size="small" onClick={()=>{setSp(new URLSearchParams(),{replace:true});setSearchInput("");}} sx={{ml:{md:"auto"},color:MUTED}}>Reset filters</Button>
      </Box>
      <Box sx={{display:"grid",gridTemplateColumns:{xs:"minmax(0,1fr)",md:"240px minmax(0,1fr)"},gap:3,alignItems:"start"}}>
        <Box sx={{display:{xs:"none",md:"block"},bgcolor:"white",border:`1px solid ${BORDER}`,borderRadius:2,position:"sticky",top:85}}>{filterControls}</Box>
        <Box sx={{minWidth:0}}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} sx={{mb:2}}>
            <Box><Typography sx={{fontSize:22,fontWeight:900,color:INK}}>Available listings</Typography><Typography sx={{fontSize:13,color:MUTED}}>{fetching&&!data?"Loading…":`${total} listings found`}</Typography></Box>
            <Stack direction="row" spacing={1} alignItems="center"><Select size="small" value={sort} onChange={e=>update({sort:e.target.value,page:1})} sx={{fontSize:13,minWidth:145,bgcolor:"white"}}><MenuItem value="newest">Newest first</MenuItem><MenuItem value="price_asc">Price: Low to high</MenuItem><MenuItem value="price_desc">Price: High to low</MenuItem></Select><IconButton aria-label="Grid view" onClick={()=>setLayout("grid")} sx={{color:layout==="grid"?GOLD:MUTED}}><GridViewRoundedIcon/></IconButton><IconButton aria-label="List view" onClick={()=>setLayout("list")} sx={{color:layout==="list"?GOLD:MUTED}}><ViewListRoundedIcon/></IconButton></Stack>
          </Stack>
          {error&&<Alert severity="error" sx={{mb:2}}>{error.message}</Alert>}
          {fetching&&!data&&<Stack alignItems="center" sx={{py:7}}><CircularProgress/></Stack>}
          {!fetching&&items.length===0&&<Box sx={{bgcolor:"white",border:`1px solid ${BORDER}`,borderRadius:2,p:5,textAlign:"center"}}><Typography sx={{fontWeight:800,color:INK}}>No listings match your search.</Typography><Button onClick={()=>setSp(new URLSearchParams())}>Clear filters</Button></Box>}
          <Box sx={{display:"grid",gridTemplateColumns:layout==="list"?"1fr":{xs:"repeat(2,minmax(0,1fr))",sm:"repeat(2,minmax(0,1fr))",lg:"repeat(3,minmax(0,1fr))"},gap:2}}>
            {items.map(it=>{const img=cover(it.images);return <Card key={it.id} onClick={()=>openListing(String(it.id))} sx={{cursor:"pointer",border:`1px solid ${BORDER}`,boxShadow:"0 3px 12px rgba(18,30,45,.04)",borderRadius:2,overflow:"hidden",display:layout==="list"?"flex":"block",transition:"transform .2s,box-shadow .2s","&:hover":{transform:"translateY(-3px)",boxShadow:"0 12px 30px rgba(18,30,45,.12)"}}}>
              <Box sx={{height:layout==="list"?150:{xs:120,sm:175},width:layout==="list"?"38%":"100%",flexShrink:0,position:"relative",bgcolor:"#E8ECF0",backgroundImage:img?`url("${img}")`:"none",backgroundSize:"cover",backgroundPosition:"center"}}>{it.isFeatured&&<Chip size="small" label="Featured" sx={{position:"absolute",top:10,left:10,bgcolor:GOLD,color:"white",fontWeight:800}}/>}</Box>
              <CardContent sx={{p:2,flex:1,"&:last-child":{pb:2}}}><Typography sx={{fontSize:18,color:GOLD,fontWeight:900}}>{money(it.price,it.currency||"USD")}</Typography><Typography sx={{fontWeight:800,color:INK,fontSize:14,mt:.5,overflow:"hidden",whiteSpace:"nowrap",textOverflow:"ellipsis"}}>{it.title}</Typography><Box sx={{ display: "flex", flexWrap: "wrap", gap: .6, mt: 1.2 }}>
                  {listingSpecs(it.attributeValues).map((spec) => (
                    <Chip
                      key={spec}
                      size="small"
                      label={spec}
                      sx={{
                        maxWidth: "100%",
                        fontSize: 10,
                        height: 24,
                        bgcolor: "#F3F3F3",
                        color: "#444",
                      }}
                    />
                  ))}
                </Box>
                <Stack direction="row" alignItems="center" spacing={.5} sx={{mt:1.5}}>
                  <PlaceRoundedIcon sx={{fontSize:15,color:MUTED}}/>
                  <Typography sx={{fontSize:12,color:MUTED}}>
                    {[it.city,it.region,it.country].filter(Boolean).join(", ")||"Location not specified"}
                  </Typography>
                </Stack>
                {postedAgo(it.createdAt) && (
                  <Typography sx={{fontSize:11,color:MUTED,mt:.7}}>
                    {postedAgo(it.createdAt)}
                  </Typography>
                )}</CardContent>
            </Card>;})}
          </Box>
          {total>limit&&<Stack alignItems="center" sx={{mt:4}}><Pagination count={Math.ceil(total/limit)} page={page} onChange={(_,p)=>update({page:p})} shape="rounded"/></Stack>}
          <Box sx={{mt:4}}><AdBanner/></Box>
        </Box>
      </Box>
    </Container>
    <Drawer anchor="right" open={drawerOpen} onClose={()=>setDrawerOpen(false)} PaperProps={{sx:{width:"88vw",maxWidth:350}}}>{filterControls}<Button onClick={()=>setDrawerOpen(false)} sx={{mx:2,mb:3,bgcolor:GOLD,color:"white"}}>Show results</Button></Drawer>
  </Box>;
}
