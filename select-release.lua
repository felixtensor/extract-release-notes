-- Pandoc Lua filter that extracts a single Keep-a-Changelog version section
-- (`## [<version>]`) from a parsed GFM document.
-- Usage:
--   pandoc -f gfm-yaml_metadata_block -t gfm --wrap=none \
--     -M version=1.0.1 --lua-filter=select-release.lua CHANGELOG.md

local IDENT_PART = "[0-9A-Za-z.-]+"

local function parse_version_label(text)
  text = text:gsub("^%s+", ""):gsub("%s+$", "")
  text = text:gsub("%s+%-%s+%d%d%d%d%-%d%d%-%d%d%s+%[YANKED%]$", "")
  text = text:gsub("%s+%-%s+%d%d%d%d%-%d%d%-%d%d$", "")
  local inner = text:match("^%[(.+)%]$") or text
  if inner == "Unreleased" then
    return inner
  end
  inner = inner:gsub("^v", "")
  if
    inner:match("^%d+%.%d+%.%d+$")
    or inner:match("^%d+%.%d+%.%d+%-" .. IDENT_PART .. "$")
    or inner:match("^%d+%.%d+%.%d+%+" .. IDENT_PART .. "$")
    or inner:match("^%d+%.%d+%.%d+%-" .. IDENT_PART .. "%+" .. IDENT_PART .. "$")
  then
    return inner
  end
  return nil
end

function Pandoc(doc)
  local raw = doc.meta.version and pandoc.utils.stringify(doc.meta.version) or ""
  local target = raw:gsub("^v", "")
  if target == "" then
    io.stderr:write("Error: missing -M version=<version> metadata\n")
    os.exit(1)
  end

  local matches = 0
  local collecting = false
  local section_blocks = {}

  for _, block in ipairs(doc.blocks) do
    if block.t == "Header" and block.level == 2 then
      local label = parse_version_label(pandoc.utils.stringify(block.content))
      if label then
        if label == target then
          matches = matches + 1
          if matches > 1 then
            io.stderr:write("Error: Duplicate CHANGELOG.md section for version " .. target .. "\n")
            os.exit(1)
          end
          collecting = true
        elseif collecting then
          collecting = false
        end
      elseif collecting then
        table.insert(section_blocks, block)
      end
    elseif collecting then
      table.insert(section_blocks, block)
    end
  end

  if matches == 0 then
    io.stderr:write("Error: Missing CHANGELOG.md section for version " .. target .. "\n")
    os.exit(1)
  end
  if #section_blocks == 0 then
    io.stderr:write("Error: Empty CHANGELOG.md section for version " .. target .. "\n")
    os.exit(1)
  end

  return pandoc.Pandoc(section_blocks)
end
