import { Box, Card, Chip, Stack, Typography } from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import PlaceRoundedIcon from "@mui/icons-material/PlaceRounded";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";

type Props = {
  title: string;
  price: string;
  location: string;
  category?: string;
  image?: string;
  featured?: boolean;
  onClick: () => void;
};

// MAKUTANONI_COMPACT_PRODUCT_CARD_V1
const GOLD = "#B78316";
const INK = "#171717";

export default function MakutanoniProductCard({
  title,
  price,
  location,
  category,
  image,
  featured = false,
  onClick,
}: Props) {
  return (
    <Card
      component="button"
      onClick={onClick}
      sx={{
        width: "100%",
        height: "100%",
        p: 0,
        border: "1px solid #ECECEC",
        borderRadius: 3,
        overflow: "hidden",
        bgcolor: "#FFFFFF",
        textAlign: "left",
        font: "inherit",
        cursor: "pointer",
        boxShadow: "0 8px 28px rgba(18, 26, 40, .055)",
        transition: "transform .22s ease, box-shadow .22s ease",
        "&:hover": {
          transform: "translateY(-5px)",
          boxShadow: "0 18px 38px rgba(18, 26, 40, .13)",
        },
      }}
    >
      <Box
        sx={{
          position: "relative",
          height: { xs: 175, sm: 205, md: 225 },
          bgcolor: "#E9EDF1",
          overflow: "hidden",
          display: "grid",
          placeItems: "center",
        }}
      >
        {image ? (
          <Box
            component="img"
            src={image}
            alt={title}
            loading="lazy"
            sx={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transition: "transform .35s ease",
              ".MuiCard-root:hover &": { transform: "scale(1.045)" },
            }}
          />
        ) : (
          <CategoryRoundedIcon sx={{ fontSize: 56, color: "#AEB6C1" }} />
        )}

        {featured && (
          <Chip
            label="★ Featured"
            size="small"
            sx={{
              position: "absolute",
              top: 12,
              left: 12,
              bgcolor: "#FFE5A3",
              color: "#48300A",
              fontWeight: 850,
              fontSize: 11,
              boxShadow: "0 3px 12px rgba(0,0,0,.12)",
            }}
          />
        )}
      </Box>

      <Box sx={{ p: { xs: 1.25, md: 1.5 }, minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: { xs: 13, md: 15 },
            fontWeight: 850,
            color: INK,
            lineHeight: 1.35,
            minHeight: 0,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {title}
        </Typography>

        <Stack direction="row" alignItems="center" spacing={0.4} sx={{ mt: 0.35, color: "#7B8492" }}>
          <PlaceRoundedIcon sx={{ fontSize: 15, flexShrink: 0 }} />
          <Typography
            sx={{
              fontSize: 11,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {location || "Location not specified"}
          </Typography>
        </Stack>

        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="end"
          spacing={0.5}
          sx={{ mt: 0.8 }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                color: GOLD,
                fontWeight: 900,
                fontSize: { xs: 15, md: 19 },
                letterSpacing: "-0.025em",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {price}
            </Typography>
          </Box>

          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              bgcolor: "#FBF4E7",
              color: GOLD,
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <ArrowForwardRoundedIcon sx={{ fontSize: 19 }} />
          </Box>
        </Stack>

        {category && (
          <Typography
            sx={{
              display: "inline-block",
              mt: 0.4,
              px: 1.1,
              py: 0.45,
              borderRadius: 5,
              bgcolor: "#FBF4E7",
              color: "#92620C",
              fontSize: 10,
              fontWeight: 800,
            }}
          >
            {category}
          </Typography>
        )}
      </Box>
    </Card>
  );
}
