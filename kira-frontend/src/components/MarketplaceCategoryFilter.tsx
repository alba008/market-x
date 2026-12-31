// MAKUTANONI_COMMERCIAL_CATEGORY_FILTER_V1
import { useState } from "react";
import { Box, Button, Collapse, Stack } from "@mui/material";

import DirectionsCarOutlinedIcon from "@mui/icons-material/DirectionsCarOutlined";
import AgricultureOutlinedIcon from "@mui/icons-material/AgricultureOutlined";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import DevicesOutlinedIcon from "@mui/icons-material/DevicesOutlined";
import DiamondOutlinedIcon from "@mui/icons-material/DiamondOutlined";
import CheckroomOutlinedIcon from "@mui/icons-material/CheckroomOutlined";
import ChairOutlinedIcon from "@mui/icons-material/ChairOutlined";
import GridViewOutlinedIcon from "@mui/icons-material/GridViewOutlined";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type Props = {
  categories: Category[];
  selected: string;
  onSelect: (slug: string) => void;
};

const departments = [
  {
    name: "Vehicles",
    Icon: DirectionsCarOutlinedIcon,
    pattern: /car|vehicle|truck|bus|motorcycle|automobile|boat|tyre|tire/i,
  },
  {
    name: "Machinery",
    Icon: AgricultureOutlinedIcon,
    pattern: /machinery|equipment|excavator|bulldozer|crane|tractor|forklift/i,
  },
  {
    name: "Property",
    Icon: HomeOutlinedIcon,
    pattern: /property|estate|apartment|house|land|commercial|office/i,
  },
  {
    name: "Electronics",
    Icon: DevicesOutlinedIcon,
    pattern: /electronic|phone|computer|laptop|audio|camera|gaming|tablet|television/i,
  },
  {
    name: "Minerals",
    Icon: DiamondOutlinedIcon,
    pattern: /mineral|mining|gold|gemstone|diamond|copper|gypsum/i,
  },
  {
    name: "Fashion & Beauty",
    Icon: CheckroomOutlinedIcon,
    pattern: /fashion|clothing|shoe|bag|beauty|cosmetic|watch|jewel/i,
  },
  {
    name: "Home & Living",
    Icon: ChairOutlinedIcon,
    pattern: /furniture|appliance|bedding|bath|kitchen|garden|household/i,
  },
];

function departmentFor(category: Category) {
  return departments.find(d =>
    d.pattern.test(category.name)
  )?.name || "Other categories";
}

function shortName(name: string) {
  return name
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/Construction Equipment Parts/i, "Equipment Parts")
    .replace(/Computer Accessories/i, "PC Accessories")
    .replace(/Commercial property/i, "Commercial")
    .replace(/Beauty & Cosmetics/i, "Beauty")
    .trim();
}

export default function MarketplaceCategoryFilter({
  categories,
  selected,
  onSelect,
}: Props) {
  const [expanded, setExpanded] = useState<
    Record<string, boolean>
  >({});

  const groups = [
    ...departments,
    {
      name: "Other categories",
      Icon: GridViewOutlinedIcon,
      pattern: /.*/,
    },
  ];

  return (
    <Stack spacing={0.5}>
      <Button
        fullWidth
        onClick={() => onSelect("")}
        sx={{
          justifyContent: "flex-start",
          textTransform: "none",
          fontSize: 13,
          fontWeight: selected ? 500 : 700,
          color: "#171717",
          bgcolor: selected ? "transparent" : "#F2F2F2",
          borderRadius: "8px",
          py: 1,
        }}
      >
        All categories
      </Button>

      {groups.map(({ name, Icon }) => {
        const children = categories.filter(
          c => departmentFor(c) === name
        );

        if (!children.length) return null;

        const active = children.some(c => c.slug === selected);
        const open = expanded[name] ?? active;

        return (
          <Box key={name}>
            <Button
              fullWidth
              aria-expanded={open}
              onClick={() =>
                setExpanded(previous => ({
                  ...previous,
                  [name]: !open,
                }))
              }
              startIcon={<Icon sx={{ fontSize: 19 }} />}
              endIcon={
                open
                  ? <ExpandMoreRoundedIcon />
                  : <ChevronRightRoundedIcon />
              }
              sx={{
                justifyContent: "flex-start",
                textTransform: "none",
                fontSize: 13,
                fontWeight: active ? 700 : 500,
                color: "#292929",
                py: 1.15,
                px: 1,
                borderRadius: "8px",
                textAlign: "left",
                "& .MuiButton-endIcon": {
                  ml: "auto",
                },
              }}
            >
              {name}
            </Button>

            <Collapse in={open}>
              <Stack
                spacing={0.25}
                sx={{
                  ml: 2,
                  pl: 1,
                  borderLeft: "1px solid #E5E5E5",
                  my: 0.5,
                }}
              >
                {children.map(c => (
                  <Button
                    key={c.id}
                    fullWidth
                    title={c.name}
                    onClick={() => onSelect(c.slug)}
                    sx={{
                      justifyContent: "flex-start",
                      textAlign: "left",
                      textTransform: "none",
                      fontSize: 12.5,
                      lineHeight: 1.5,
                      fontWeight: selected === c.slug ? 700 : 400,
                      color: selected === c.slug
                        ? "#171717"
                        : "#666666",
                      bgcolor: selected === c.slug
                        ? "#F2F2F2"
                        : "transparent",
                      borderRadius: "8px",
                      py: 0.8,
                    }}
                  >
                    {shortName(c.name)}
                  </Button>
                ))}
              </Stack>
            </Collapse>
          </Box>
        );
      })}
    </Stack>
  );
}
