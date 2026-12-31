// MAKUTANONI_COMMERCIAL_CARD_V2
import { Box, Card, Typography } from "@mui/material";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";

type Props = {
  title: string;
  price: string;
  location: string;
  category?: string;
  image?: string;
  featured?: boolean;
  specs?: string[];
  horizontal?: boolean;
  onClick: () => void;
};

export default function MakutanoniProductCard({
  title,
  price,
  location,
  category,
  image,
  featured = false,
  specs = [],
  horizontal = false,
  onClick,
}: Props) {
  const seenLocations = new Set<string>();

  const cleanLocation = location
    .split(",")
    .map((part) => part.trim())
    .filter((part) => {
      const key = part.toLowerCase().replace(/\s+/g, " ");
      if (!key || seenLocations.has(key)) return false;
      seenLocations.add(key);
      return true;
    })
    .map((part) =>
      /^dar es salaam$/i.test(part)
        ? "Dar es Salaam"
        : part
    )
    .join(", ");

  return (
    <Card
      component="button"
      type="button"
      onClick={onClick}
      sx={{
        width: "100%",
        height: "100%",
        minWidth: 0,
        p: 0,
        display: "flex",
        flexDirection: horizontal ? "row" : "column",
        border: "1px solid #E4E4E4",
        borderRadius: "10px",
        overflow: "hidden",
        bgcolor: "#FFFFFF",
        textAlign: "left",
        font: "inherit",
        cursor: "pointer",
        boxShadow: "none",
        transition:
          "border-color 200ms ease, box-shadow 200ms ease",
        "@media (hover: hover)": {
          "&:hover": {
            borderColor: "#B8B8B8",
            boxShadow: "0 6px 20px rgba(0,0,0,.07)",
          },
        },
        "@media (prefers-reduced-motion: reduce)": {
          transition: "none",
        },
        "&:focus-visible": {
          outline: "2px solid #171717",
          outlineOffset: 2,
        },
      }}
    >
      <Box
        sx={{
          position: "relative",
          width: horizontal ? "38%" : "100%",
          aspectRatio: "4 / 3",
          flexShrink: 0,
          bgcolor: "#F4F4F4",
          overflow: "hidden",
          display: "grid",
          placeItems: "center",
        }}
      >
        <ImageOutlinedIcon
          sx={{
            position: "absolute",
            fontSize: 32,
            color: "#A3A3A3",
          }}
        />

        {image && (
          <Box
            component="img"
            key={image}
            src={image}
            alt={title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.visibility = "hidden";
            }}
            sx={{
              position: "relative",
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        )}

        {featured && (
          <Box
            sx={{
              position: "absolute",
              top: 8,
              left: 8,
              px: 0.8,
              py: 0.4,
              bgcolor: "#FFFFFF",
              color: "#171717",
              fontSize: 10,
              fontWeight: 600,
              borderRadius: "5px",
            }}
          >
            Featured
          </Box>
        )}
      </Box>

      <Box
        sx={{
          p: { xs: 1.25, md: 1.75 },
          width: "100%",
          minWidth: 0,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 0.75,
        }}
      >
        <Typography
          sx={{
            fontSize: { xs: 14, sm: 17, md: 19 },
            fontWeight: 700,
            color: "#171717",
            lineHeight: 1.3,
            letterSpacing: "-0.025em",
            fontVariantNumeric: "tabular-nums",
            overflowWrap: "break-word",
          }}
        >
          {price}
        </Typography>

        <Typography
          sx={{
            fontSize: { xs: 13, md: 14 },
            fontWeight: 600,
            color: "#252525",
            lineHeight: 1.4,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {title}
        </Typography>

        {(specs.length > 0 || category) && (
          <Typography
            sx={{
              fontSize: 11.5,
              fontWeight: 400,
              color: "#666666",
              lineHeight: 1.5,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {specs.length
              ? specs.slice(0, 3).join(" · ")
              : category}
          </Typography>
        )}

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.4,
            mt: "auto",
            pt: 1,
            borderTop: "1px solid #EEEEEE",
            minWidth: 0,
            color: "#666666",
          }}
        >
          <LocationOnOutlinedIcon
            sx={{ fontSize: 14, flexShrink: 0 }}
          />
          <Typography
            sx={{
              fontSize: 11.5,
              fontWeight: 400,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {cleanLocation || "Location not specified"}
          </Typography>
        </Box>
      </Box>
    </Card>
  );
}
