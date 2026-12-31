import { useRef, useState } from "react";
import { Box, Chip, IconButton, Typography } from "@mui/material";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

type ListingImage = {
  isCover?: boolean;
  sortOrder?: number;
  imageUrl?: string;
  thumbnailUrl?: string;
};

type Props = {
  images?: ListingImage[];
  title: string;
  featured?: boolean;
  height?: number | Record<string, number>;
  width?: string;
  mediaUrl: (url?: string) => string;
  onOpen: () => void;
};

export default function ListingImageCarousel({
  images,
  title,
  featured = false,
  height = 175,
  width = "100%",
  mediaUrl,
  onOpen,
}: Props) {
  const [index, setIndex] = useState(0);
  const startX = useRef<number | null>(null);
  const suppressClick = useRef(false);

  const photos = [...(images || [])]
    .sort((a, b) => {
      if (a.isCover !== b.isCover) return a.isCover ? -1 : 1;
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    })
    .map((photo) => mediaUrl(photo.imageUrl || photo.thumbnailUrl))
    .filter(Boolean);

  const total = photos.length;
  const active = Math.min(index, Math.max(0, total - 1));

  const move = (direction: number) => {
    if (total < 2) return;
    setIndex((current) => (current + direction + total) % total);
  };

  return (
    <Box
      onClick={(event) => {
        event.stopPropagation();
        if (suppressClick.current) {
          suppressClick.current = false;
          event.stopPropagation();
          return;
        }
        onOpen();
      }}
      onTouchStart={(event) => {
        startX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (startX.current === null || total < 2) return;

        const distance = event.changedTouches[0].clientX - startX.current;
        startX.current = null;

        if (Math.abs(distance) > 40) {
          suppressClick.current = true;
          move(distance < 0 ? 1 : -1);
        }
      }}
      onTouchCancel={() => {
        startX.current = null;
      }}
      sx={{
        height,
        width,
        flexShrink: 0,
        position: "relative",
        overflow: "hidden",
        bgcolor: "#E8ECF0",
        cursor: "pointer",
        touchAction: "pan-y",
      }}
    >
      {total ? (
        <Box
          component="img"
          src={photos[active]}
          alt={`${title} - image ${active + 1}`}
          loading="lazy"
          draggable={false}
          sx={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
            userSelect: "none",
          }}
        />
      ) : (
        <Box
          sx={{
            height: "100%",
            display: "grid",
            placeItems: "center",
          }}
        >
          <Typography variant="caption" color="text.secondary">
            No image available
          </Typography>
        </Box>
      )}

      {featured && (
        <Chip
          size="small"
          label="Featured"
          sx={{
            position: "absolute",
            top: 10,
            left: 10,
            bgcolor: "#B58B35",
            color: "#fff",
            fontWeight: 800,
            pointerEvents: "none",
          }}
        />
      )}

      {total > 1 && (
        <>
          {[
            { direction: -1, left: 7, label: "Previous image" },
            { direction: 1, right: 7, label: "Next image" },
          ].map(({ direction, label, ...position }) => (
            <IconButton
              key={direction}
              aria-label={label}
              size="small"
              onClick={(event) => {
                event.stopPropagation();
                move(direction);
              }}
              sx={{
                position: "absolute",
                top: "50%",
                transform: "translateY(-50%)",
                ...position,
                bgcolor: "rgba(0,0,0,.55)",
                color: "#fff",
                "&:hover": { bgcolor: "rgba(0,0,0,.75)" },
              }}
            >
              {direction === -1 ? (
                <ChevronLeftRoundedIcon />
              ) : (
                <ChevronRightRoundedIcon />
              )}
            </IconButton>
          ))}

          <Box
            sx={{
              position: "absolute",
              right: 9,
              bottom: 9,
              bgcolor: "rgba(0,0,0,.65)",
              color: "#fff",
              borderRadius: 2,
              px: 1,
              py: 0.35,
              fontSize: 11,
              fontWeight: 700,
              pointerEvents: "none",
            }}
          >
            {active + 1} / {total}
          </Box>
        </>
      )}
    </Box>
  );
}
