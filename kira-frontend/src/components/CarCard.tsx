import {
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Chip,
  Stack,
  Typography,
  IconButton,
  Box,
  Divider,
} from "@mui/material";
import FavoriteBorderRoundedIcon from "@mui/icons-material/FavoriteBorderRounded";
import FavoriteRoundedIcon from "@mui/icons-material/FavoriteRounded";
import { toAbsUrl } from "../lib/media";

type Img = { thumbnailUrl?: string | null; imageUrl?: string | null; isCover?: boolean | null };
type Dealer = { dealershipName?: string | null; city?: string | null; region?: string | null };

export type Listing = {
  id: string;
  title: string;
  price: string;
  year: number;
  make: string;
  model: string;
  city?: string | null;
  region?: string | null;

  // ✅ If you have these in your data, they’ll show nicely. If not, it will gracefully fallback.
  mileage?: number | null;
  fuel?: string | null;
  transmission?: string | null;

  images: Img[];
  dealer: Dealer;
  isFavorited?: boolean | null;
};

function SpecPill({ label }: { label: string }) {
  return (
    <Box
      sx={{
        px: 1,
        py: 0.35,
        borderRadius: 999,
        bgcolor: "action.hover",
        border: "1px solid",
        borderColor: "divider",
        fontSize: 12,
        fontWeight: 800,
        lineHeight: 1.2,
        whiteSpace: "nowrap",
        maxWidth: "100%",
        overflow: "hidden",
        textOverflow: "ellipsis",
      }}
      title={label}
    >
      {label}
    </Box>
  );
}

export function CarCard({
  item,
  onOpen,
  onToggleFav,
  favLoading,
}: {
  item: Listing;
  onOpen: () => void;
  onToggleFav?: () => void;
  favLoading?: boolean;
}) {
  const cover = item.images?.find((i) => i.isCover) || item.images?.[0];
  const img = toAbsUrl(cover?.thumbnailUrl || cover?.imageUrl || "");

  const locationCity = item.city || item.dealer?.city || "—";
  const locationRegion = item.region || item.dealer?.region || "—";

  // ✅ Specs (show what you have; fallback to basics)
  const specs: string[] = [
    `${item.year}`,
    item.transmission ? item.transmission : "Auto/Manual",
    item.fuel ? item.fuel : "Fuel",
    item.mileage != null ? `${Number(item.mileage).toLocaleString()} mi` : "Mileage",
  ].filter(Boolean);

  return (
    <Card
      elevation={0}
      sx={{
        height: "100%",
        overflow: "hidden",
        borderRadius: 1,
        border: "1px solid",
        borderColor: "divider",
        transition: "transform .15s ease, box-shadow .15s ease",
        "&:hover": { transform: "translateY(-3px)", boxShadow: 3 },
      }}
    >
      <CardActionArea
        onClick={onOpen}
        sx={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "stretch",
        }}
      >
        {/* Image */}
        <Box sx={{ position: "relative" }}>
          <CardMedia
            component="img"
            height={190}
            image={img || undefined}
            alt={item.title}
            sx={{
              objectFit: "cover",
              bgcolor: "action.hover",
            }}
          />

          {/* Top left tag */}
          <Chip
            label={`${item.year} • ${item.make} ${item.model}`}
            size="small"
            sx={{
              position: "absolute",
              left: 10,
              top: 10,
              color: "white",
              bgcolor: "rgba(0,0,0,0.55)",
              border: "1px solid rgba(255,255,255,0.14)",
              backdropFilter: "blur(6px)",
              fontWeight: 900,
            }}
          />

          {/* Favorite */}
          {onToggleFav && (
            <IconButton
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleFav();
              }}
              disabled={favLoading}
              sx={{
                position: "absolute",
                right: 8,
                top: 8,
                bgcolor: "rgba(0,0,0,0.45)",
                border: "1px solid rgba(255,255,255,0.14)",
                backdropFilter: "blur(6px)",
                "&:hover": { bgcolor: "rgba(0,0,0,0.60)" },
              }}
            >
              {item.isFavorited ? (
                <FavoriteRoundedIcon color="primary" />
              ) : (
                <FavoriteBorderRoundedIcon sx={{ color: "white" }} />
              )}
            </IconButton>
          )}
        </Box>

        {/* Main content (flex-grow so specs stay bottom) */}
        <CardContent sx={{ width: "100%", flexGrow: 1, pb: 1.25 }}>
          <Stack spacing={0.7}>
            <Typography sx={{ fontWeight: 900 }} noWrap title={item.title}>
              {item.title}
            </Typography>

            <Stack direction="row" alignItems="baseline" justifyContent="space-between" spacing={1}>
              <Typography sx={{ color: "primary.main", fontWeight: 950, letterSpacing: 0.2 }}>
                ${Number(item.price || 0).toLocaleString()}
              </Typography>
              {item.dealer?.dealershipName ? (
                <Typography variant="caption" color="text.secondary" noWrap title={item.dealer.dealershipName || ""}>
                  {item.dealer.dealershipName}
                </Typography>
              ) : null}
            </Stack>

            <Typography variant="body2" color="text.secondary" noWrap>
              {locationCity} • {locationRegion}
            </Typography>
          </Stack>
        </CardContent>

        {/* Bottom specs bar */}
        <Box sx={{ width: "100%" }}>
          <Divider />
          <Box
            sx={{
              px: 1.5,
              py: 1.25,
              display: "flex",
              gap: 1,
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "flex-start",
              bgcolor: "background.paper",
            }}
          >
            {specs.slice(0, 4).map((s, idx) => (
              <SpecPill key={`${item.id}-spec-${idx}`} label={s} />
            ))}
          </Box>
        </Box>
      </CardActionArea>
    </Card>
  );
}
