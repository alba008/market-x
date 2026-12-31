import { friendlyGraphQLErrorMessage } from "../graphql/friendlyErrors";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { gql, useMutation, useQuery } from "urql";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Box, Button, Checkbox, CircularProgress, Container, Divider, Drawer, FormControlLabel, IconButton, MenuItem, Pagination, Select, Stack, TextField, Typography } from "@mui/material";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import InputAdornment from "@mui/material/InputAdornment";

import GridViewRoundedIcon from "@mui/icons-material/GridViewRounded";
import ViewListRoundedIcon from "@mui/icons-material/ViewListRounded";
import MarketplaceCategoryFilter from "../components/MarketplaceCategoryFilter";
import AdBanner from "../components/AdBanner";
import { listingSpecs, type ListingAttribute } from "../utils/listingDisplay";

import MakutanoniProductCard from "../components/MakutanoniProductCard";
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
function money(value?:number|string,currency="USD") {
  if (value == null) return "Price on request";
  const n=Number(value); if (!Number.isFinite(n)) return String(value);
  try { return new Intl.NumberFormat(undefined,{style:"currency",currency,currencyDisplay:"code",minimumFractionDigits:0,maximumFractionDigits:2}).format(n); } catch { return `${currency} ${n.toLocaleString()}`; }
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
    <Stack spacing={2} sx={{p:2}}>
      <Stack direction="row" alignItems="center" justifyContent="space-between"><Typography sx={{fontWeight:700,color:INK}}>Filter listings</Typography><Button size="small" onClick={()=>{setSp(new URLSearchParams(),{replace:true});setSearchInput("");}}>Clear all</Button></Stack>
      <Divider />
      <Box>
        <Typography sx={{fontWeight:700,color:INK,mb:1.5,fontSize:14}}>
          Categories
        </Typography>

        <MarketplaceCategoryFilter
          categories={categories}
          selected={category}
          onSelect={(slug) => update({category:slug,page:1})}
        />
      </Box>

      <Divider />
      <Box><Typography sx={{fontWeight:600,color:INK,mb:1.5,fontSize:14}}>Price range</Typography><Stack direction="row" spacing={1}><TextField size="small" label="Min" type="number" inputProps={{min:0}} value={priceMin} onChange={e=>update({priceMin:e.target.value,page:1})}/><TextField size="small" label="Max" type="number" inputProps={{min:0}} value={priceMax} onChange={e=>update({priceMax:e.target.value,page:1})}/></Stack></Box>
      <Divider />
      <FormControlLabel control={<Checkbox checked={featuredOnly} onChange={e=>update({featuredOnly:e.target.checked?"1":"",page:1})} sx={{color:GOLD,"&.Mui-checked":{color:GOLD}}}/>} label="Featured listings only" sx={{"& .MuiTypography-root":{fontSize:14,color:INK}}}/>

    </Stack>
  );
  return <Box sx={{bgcolor:"#FFFFFF",minHeight:"100vh",pb:6}}>
    {/* MAKUTANONI_COMMERCIAL_EXPLORE_V1 */}
    <Box
      sx={{
        bgcolor:"#F7F7F7",
        borderBottom:"1px solid #E5E5E5",
      }}
    >
      <Container maxWidth="lg" sx={{py:{xs:2.5,md:3.5}}}>
        <Typography
          component="h1"
          sx={{
            fontSize:{xs:25,md:34},
            fontWeight:700,
            letterSpacing:"-0.035em",
            color:INK,
            lineHeight:1.2,
          }}
        >
          Explore marketplace
        </Typography>

        <Typography sx={{color:MUTED,fontSize:14,mt:1,mb:2.5}}>
          Discover vehicles, machinery and more.
        </Typography>

        <Box
          component="form"
          onSubmit={search}
          sx={{
            display:"flex",
            gap:1,
            maxWidth:760,
            alignItems:"stretch",
          }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder="What are you looking for?"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon sx={{color:MUTED,fontSize:22}} />
                </InputAdornment>
              ),
            }}
            value={searchInput}
            onChange={e=>setSearchInput(e.target.value)}
            inputProps={{"aria-label":"Search marketplace"}}
            sx={{
              bgcolor:"#FFFFFF",
              "& .MuiOutlinedInput-root":{
                borderRadius:"10px",
              },
            }}
          />

          <Button
            type="submit"
            variant="contained"
            disableElevation
            sx={{
              bgcolor:INK,
              color:"#FFFFFF",
              borderRadius:"10px",
              px:{xs:2,md:3},
              flexShrink:0,
              textTransform:"none",
              boxShadow:"none",
              "&:hover":{bgcolor:"#333333"},
            }}
          >
            Search
          </Button>
        </Box>
      </Container>
    </Box>

    <Container maxWidth="lg" sx={{pt:3}}>

      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{display:{xs:"flex",md:"none"},mb:2}}
      >
        <Button
          variant="outlined"
          startIcon={<TuneRoundedIcon/>}
          onClick={()=>setDrawerOpen(true)}
          sx={{
            color:INK,
            borderColor:"#DDDDDD",
            borderRadius:"10px",
            textTransform:"none",
          }}
        >
          Filters
        </Button>

        {category && (
          <Button
            size="small"
            onClick={()=>update({category:"",page:1})}
            sx={{color:MUTED,textTransform:"none"}}
          >
            {categories.find(c=>c.slug===category)?.name || "Category"} ×
          </Button>
        )}
      </Stack>

      <Box sx={{display:"grid",gridTemplateColumns:{xs:"minmax(0,1fr)",md:"240px minmax(0,1fr)"},gap:3,alignItems:"start"}}>
        <Box sx={{display:{xs:"none",md:"block"},bgcolor:"white",border:`1px solid ${BORDER}`,borderRadius:"12px",position:"sticky",top:85,maxHeight:"calc(100vh - 105px)",overflowY:"auto"}}>{filterControls}</Box>
        <Box sx={{minWidth:0}}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} sx={{mb:2}}>
            <Box><Typography sx={{fontSize:{xs:19,md:22},fontWeight:650,color:INK}}>Available listings</Typography><Typography sx={{fontSize:13,color:MUTED}}>{fetching&&!data?"Loading…":`${total} listings found`}</Typography></Box>
            <Stack direction="row" spacing={1} alignItems="center"><Select size="small" value={sort} onChange={e=>update({sort:e.target.value,page:1})} sx={{fontSize:13,minWidth:145,bgcolor:"white"}}><MenuItem value="newest">Newest first</MenuItem><MenuItem value="price_asc">Price: Low to high</MenuItem><MenuItem value="price_desc">Price: High to low</MenuItem></Select><IconButton aria-label="Grid view"
                  aria-pressed={layout==="grid"}
                  onClick={()=>setLayout("grid")}
                  sx={{
                    color:layout==="grid"?INK:MUTED,
                    bgcolor:layout==="grid"?"#EEEEEE":"transparent",
                    borderRadius:"8px",
                  }}><GridViewRoundedIcon/></IconButton><IconButton aria-label="List view"
                  aria-pressed={layout==="list"}
                  onClick={()=>setLayout("list")}
                  sx={{
                    color:layout==="list"?INK:MUTED,
                    bgcolor:layout==="list"?"#EEEEEE":"transparent",
                    borderRadius:"8px",
                  }}><ViewListRoundedIcon/></IconButton></Stack>
          </Stack>
          {error&&<Alert severity="error" sx={{mb:2}}>{friendlyGraphQLErrorMessage(error.message)}</Alert>}
          {fetching&&!data&&<Stack alignItems="center" sx={{py:7}}><CircularProgress/></Stack>}
          {!fetching&&items.length===0&&<Box sx={{bgcolor:"white",border:`1px solid ${BORDER}`,borderRadius:"12px",p:5,textAlign:"center"}}><Typography sx={{fontWeight:600,color:INK}}>No listings match your search.</Typography><Button onClick={()=>setSp(new URLSearchParams())}>Clear filters</Button></Box>}
          <Box sx={{display:"grid",gridTemplateColumns:layout==="list"?"1fr":{xs:"repeat(2,minmax(0,1fr))",lg:"repeat(3,minmax(0,1fr))"},gap:{xs:1.25,sm:2}}}>
            {items.map(it => {
              const photos = [...(it.images || [])].sort(
                (a, b) => Number(Boolean(b.isCover)) -
                  Number(Boolean(a.isCover)) ||
                  (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
              );

              const cover = photos.find(
                photo => photo.imageUrl || photo.thumbnailUrl
              );

              return (
                <MakutanoniProductCard
                  key={it.id}
                  title={it.title}
                  price={money(it.price, it.currency || "USD")}
                  location={[it.city, it.region].filter(Boolean).join(", ")}
                  image={mediaUrl(cover?.thumbnailUrl || cover?.imageUrl)}
                  featured={Boolean(it.isFeatured)}
                  specs={listingSpecs(it.attributeValues)}
                  horizontal={layout === "list"}
                  onClick={() => openListing(String(it.id))}
                />
              );
            })}
          </Box>
          {total>limit&&<Stack alignItems="center" sx={{mt:4}}><Pagination count={Math.ceil(total/limit)} page={page} onChange={(_,p)=>update({page:p})} shape="rounded"/></Stack>}
          <Box sx={{mt:4}}><AdBanner/></Box>
        </Box>
      </Box>
    </Container>
    <Drawer anchor="right" open={drawerOpen} onClose={()=>setDrawerOpen(false)} PaperProps={{sx:{width:"90vw",maxWidth:380,borderRadius:"16px 0 0 16px"}}}>{filterControls}<Button onClick={()=>setDrawerOpen(false)} variant="contained"
        disableElevation
        sx={{
          mx:2,
          mb:3,
          py:1.25,
          bgcolor:INK,
          color:"white",
          borderRadius:"10px",
          "&:hover":{bgcolor:"#333333"},
        }}>Show results</Button></Drawer>
  </Box>;
}
