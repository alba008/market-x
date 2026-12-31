// MAKUTANONI_COMMERCIAL_CATEGORIES_V1
import { Box, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

import DirectionsCarOutlinedIcon from "@mui/icons-material/DirectionsCarOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import AgricultureOutlinedIcon from "@mui/icons-material/AgricultureOutlined";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import SmartphoneOutlinedIcon from "@mui/icons-material/SmartphoneOutlined";
import DiamondOutlinedIcon from "@mui/icons-material/DiamondOutlined";
import CheckroomOutlinedIcon from "@mui/icons-material/CheckroomOutlined";
import LaptopOutlinedIcon from "@mui/icons-material/LaptopOutlined";
import HeadphonesOutlinedIcon from "@mui/icons-material/HeadphonesOutlined";
import SportsEsportsOutlinedIcon from "@mui/icons-material/SportsEsportsOutlined";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import KitchenOutlinedIcon from "@mui/icons-material/KitchenOutlined";
import DirectionsBoatOutlinedIcon from "@mui/icons-material/DirectionsBoatOutlined";
import BuildOutlinedIcon from "@mui/icons-material/BuildOutlined";
import GridViewOutlinedIcon from "@mui/icons-material/GridViewOutlined";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type Props = {
  categories: Category[];
  categoryImages?: {
    categorySlug: string;
    imageUrl: string;
  }[];
  selectedCategory?: string;
  onSelectCategory?: (slug: string) => void;
};

const departments = [
  { match: /^(cars|vehicles|automobiles)$/i, label: "Cars", Icon: DirectionsCarOutlinedIcon },
  { match: /^(trucks|commercial vehicles)$/i, label: "Trucks", Icon: LocalShippingOutlinedIcon },
  { match: /^(heavy machinery|machinery|heavy equipment|construction equipment|bulldozers)$/i, label: "Machinery", Icon: AgricultureOutlinedIcon },
  { match: /^(property|real estate|houses|apartments)$/i, label: "Property", Icon: HomeOutlinedIcon },
  { match: /^(phones|mobile phones|smartphones|mobile phones and tablets)$/i, label: "Phones", Icon: SmartphoneOutlinedIcon },
  { match: /^(minerals|mining|gemstones|gold)$/i, label: "Minerals", Icon: DiamondOutlinedIcon },
  { match: /^(fashion|clothing|clothes)$/i, label: "Fashion", Icon: CheckroomOutlinedIcon },
  { match: /^(electronics|computers|laptops)$/i, label: "Electronics", Icon: LaptopOutlinedIcon },
];

function presentation(category: Category) {
  const name = category.name.trim();

  if (/audio|speaker|headphone/i.test(name))
    return { label: "Audio", Icon: HeadphonesOutlinedIcon };

  if (/gaming|console/i.test(name))
    return { label: "Gaming", Icon: SportsEsportsOutlinedIcon };

  if (/computer/i.test(name))
    return { label: /accessor/i.test(name) ? "PC Accessories" : "Computers", Icon: LaptopOutlinedIcon };

  if (/car accessories|car parts/i.test(name))
    return { label: name, Icon: BuildOutlinedIcon };

  if (/construction equipment parts/i.test(name))
    return { label: "Machinery Parts", Icon: BuildOutlinedIcon };

  if (/beauty|cosmetic/i.test(name))
    return { label: "Beauty", Icon: ShoppingBagOutlinedIcon };

  if (/commercial property/i.test(name))
    return { label: "Commercial", Icon: HomeOutlinedIcon };

  if (/appliance/i.test(name))
    return { label: "Appliances", Icon: KitchenOutlinedIcon };

  if (/boat/i.test(name))
    return { label: "Boats", Icon: DirectionsBoatOutlinedIcon };

  if (/bag/i.test(name))
    return { label: "Bags", Icon: ShoppingBagOutlinedIcon };

  const department = departments.find((d) => d.match.test(name));

  return department || {
    label: name.replace(/\s*\([^)]*\)/g, "").trim(),
    Icon: GridViewOutlinedIcon,
  };
}

export default function MarketCategoryTiles({
  categories,
  categoryImages = [],
  selectedCategory = "",
  onSelectCategory,
}: Props) {
  if (!categories.length) return null;

  const ordered = [...categories].sort((a, b) => {
    const ai = departments.findIndex((d) => d.match.test(a.name.trim()));
    const bi = departments.findIndex((d) => d.match.test(b.name.trim()));

    return (ai < 0 ? 100 : ai) - (bi < 0 ? 100 : bi);
  });

  // MAKUTANONI_UNIQUE_CATEGORY_TILES_V1
  const seenLabels = new Set<string>();

  const uniqueCategories = ordered.filter((category) => {
    const label = presentation(category)
      .label.trim().toLowerCase();

    if (seenLabels.has(label)) return false;

    seenLabels.add(label);
    return true;
  });

  const visible = uniqueCategories.slice(0, 7);

  const imageBySlug = new Map(
    categoryImages
      .filter((item) => item.categorySlug && item.imageUrl)
      .map((item) => [
        item.categorySlug.trim().toLowerCase(),
        item.imageUrl,
      ])
  );

  const tileStyle = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 1,
    border: 0,
    p: 0.5,
    borderRadius: "10px",
    transition: "background-color 200ms ease",
    "@media (hover: hover)": {
      "&:hover": {
        bgcolor: "#F7F7F7",
      },
    },
    bgcolor: "transparent",
    color: "#171717",
    cursor: "pointer",
    font: "inherit",
    textDecoration: "none",
    minWidth: 0,
    "&:focus-visible": {
      outline: "2px solid #171717",
    },
  } as const;

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(4,minmax(0,1fr))",
          md: "repeat(8,minmax(0,1fr))",
        },
        gap: { xs: 1.5, md: 2 },
        py: 1,
      }}
    >
      {visible.map((category) => {
        const { label, Icon } = presentation(category);
        const active = selectedCategory === category.slug;
        const imageUrl = imageBySlug.get(
          category.slug.trim().toLowerCase()
        );

        return (
          <Box
            key={category.id}
            component="button"
            type="button"
            title={category.name}
            aria-pressed={active}
            onClick={() =>
              onSelectCategory?.(active ? "" : category.slug)
            }
            sx={tileStyle}
          >
            <Box
              sx={{
                width: "100%",
                aspectRatio: "4 / 3",
                borderRadius: "8px",
                position: "relative",
                overflow: "hidden",
                display: "grid",
                placeItems: "center",
                bgcolor: active ? "#171717" : "#F4F4F4",
                color: active ? "#FFFFFF" : "#292929",
                border: active
                  ? "2px solid #171717"
                  : "1px solid #E8E8E8",
                transition: "background-color .2s",
              }}
            >
              <Icon sx={{ fontSize: { xs: 27, md: 36 } }} />

              {imageUrl && (
                <Box
                  component="img"
                  key={imageUrl}
                  src={imageUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                  sx={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
              )}
            </Box>

            <Typography
              sx={{
                fontSize: { xs: 11, md: 13 },
                fontWeight: 600,
                lineHeight: 1.3,
                textAlign: "center",
              }}
            >
              {label}
            </Typography>
          </Box>
        );
      })}

      <Box
        component={RouterLink}
        to="/marketplace"
        sx={tileStyle}
      >
        <Box
          sx={{
            width: "100%",
            aspectRatio: "4 / 3",
            borderRadius: "8px",
            display: "grid",
            placeItems: "center",
            bgcolor: "#F4F4F4",
            border: "1px solid #E8E8E8",
          }}
        >
          <GridViewOutlinedIcon sx={{ fontSize: { xs: 27, md: 32 } }} />
        </Box>

        <Typography sx={{ fontSize: { xs: 11, md: 13 }, fontWeight: 600 }}>
          More
        </Typography>
      </Box>
    </Box>
  );
}
