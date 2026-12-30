import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowUpDown, Scissors, Trash2 } from 'lucide-react';
import { ITEM_DEFS, RECIPES } from '../game/data';
import { buildCraftingTablePlacement, canCraft, countItem } from '../game/rules';
import {
  ArmorSlot,
  HudSnapshot,
  ItemDef,
  Recipe,
  normalizeCharacterAppearance,
} from '../game/types';
import { ItemIcon } from './ItemIcon';

interface InventoryModalProps {
  snap: HudSnapshot;
  nearTable: boolean;
  onClose: () => void;
  onCraft: (recipeId: string) => void;
  onCreativeGive?: (itemId: string, single?: boolean, targetSlot?: number | null) => void;
  onCreativeClearSlot?: (slotIdx: number) => void;
  onSlotClick: (slotIdx: number) => void;
  onMoveSlot: (fromIdx: number, toIdx: number, splitHalf?: boolean) => void;
  onSortBackpack: () => void;
  onDropSlot: (slotIdx: number, single?: boolean) => void;
  onUnequipArmor: (slot: ArmorSlot) => void;
  onEquipArmorFromDrag?: (
    targetSlot: ArmorSlot,
    source: { fromSlotIdx?: number | null; creativeItemId?: string | null }
  ) => void;
}

const ARMOR_SLOTS: { slot: ArmorSlot; label: string }[] = [
  { slot: 'helmet', label: 'Đầu' },
  { slot: 'chestplate', label: 'Thân' },
  { slot: 'leggings', label: 'Chân' },
  { slot: 'boots', label: 'Giày/Tay' },
];

const CAT_LABELS: { id: 'all' | Recipe['category']; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'tools', label: 'Công cụ' },
  { id: 'blocks', label: 'Khối' },
  { id: 'armor', label: 'Giáp' },
  { id: 'food', label: 'Thức ăn' },
  { id: 'misc', label: 'Khác' },
];

const CREATIVE_CAT_LABELS: { id: 'all' | ItemDef['category']; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'block', label: 'Khối' },
  { id: 'tool', label: 'Công cụ' },
  { id: 'weapon', label: 'Vũ khí' },
  { id: 'armor', label: 'Giáp' },
  { id: 'food', label: 'Thức ăn' },
  { id: 'material', label: 'Nguyên liệu' },
  { id: 'misc', label: 'Khác' },
];

const TIER_ARMOR_PALETTE: Record<string, { main: string; hi: string; dark: string }> = {
  leather: { main: '#a06540', hi: '#c9885c', dark: '#6d4126' },
  iron: { main: '#d8d8d8', hi: '#ffffff', dark: '#8d8d8d' },
  gold: { main: '#facc15', hi: '#fef08a', dark: '#b45309' },
  diamond: { main: '#38e8e1', hi: '#a5f3fc', dark: '#0d9488' },
  netherite: { main: '#52494d', hi: '#7c7175', dark: '#272225' },
  warm: { main: '#d97757', hi: '#f4a282', dark: '#9a462b' },
  warm_coat: { main: '#d97757', hi: '#f4a282', dark: '#9a462b' },
  raincoat: { main: '#facc15', hi: '#fef08a', dark: '#ca8a04' },
  cooling_coat: { main: '#38bdf8', hi: '#e0f2fe', dark: '#0284c7' },
  headphones: { main: '#1e293b', hi: '#38bdf8', dark: '#0f172a' },
};

/** Pixel-art Minecraft player doll rendered inside the solid black portrait preview box. */
function ClassicPlayerPreview({ snap }: { snap: HudSnapshot }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const app = normalizeCharacterAppearance(snap.appearance);
    const helmTier = snap.armor.helmet ? ITEM_DEFS[snap.armor.helmet.id]?.armorTier ?? '' : '';
    const chestTier = snap.armor.chestplate ? ITEM_DEFS[snap.armor.chestplate.id]?.armorTier ?? '' : '';
    const legTier = snap.armor.leggings ? ITEM_DEFS[snap.armor.leggings.id]?.armorTier ?? '' : '';
    const bootTier = snap.armor.boots ? ITEM_DEFS[snap.armor.boots.id]?.armorTier ?? '' : '';

    const helm = TIER_ARMOR_PALETTE[helmTier] ?? null;
    const chest = TIER_ARMOR_PALETTE[chestTier] ?? null;
    const legs = TIER_ARMOR_PALETTE[legTier] ?? null;
    const boots = TIER_ARMOR_PALETTE[bootTier] ?? null;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, c.width, c.height);

    // Draw crisp 16x32 pixel Minecraft avatar centered inside 96x136 canvas
    const px = 4;
    const ox = Math.floor((c.width - 16 * px) / 2);
    const oy = 10;
    const r = (x: number, y: number, w: number, h: number, col: string) => {
      ctx.fillStyle = col;
      ctx.fillRect(ox + x * px, oy + y * px, w * px, h * px);
    };

    // Head base
    r(4, 0, 8, 8, app.skinTone);
    r(4, 0, 8, 2, app.hairColor);
    r(4, 2, 1, 2, app.hairColor);
    r(11, 2, 1, 2, app.hairColor);
    // Eyes
    r(5, 4, 2, 1, '#ffffff');
    r(6, 4, 1, 1, app.eyeColor);
    r(9, 4, 2, 1, '#ffffff');
    r(9, 4, 1, 1, app.eyeColor);
    // Cute mouth / nose
    r(7, 5, 2, 1, '#c88b6d');
    r(6, 6, 4, 1, '#9c5a44');

    // Helmet overlay
    if (helm) {
      r(3.5, -0.5, 9, 3, helm.main);
      r(4, -0.5, 8, 1, helm.hi);
      r(3.5, 2, 1.5, 5, helm.dark);
      r(11, 2, 1.5, 5, helm.dark);
      r(7, 2, 2, 2, helm.main);
    }

    // Torso
    r(4, 8, 8, 12, app.shirtColor);
    if (chest) {
      r(3.5, 8, 9, 10, chest.main);
      r(4.5, 8.5, 7, 2, chest.hi);
      r(5, 11, 6, 1, chest.dark);
      r(4, 16, 8, 2, chest.dark);
    }

    // Left arm (viewer left)
    r(0, 8, 4, 4, chest ? chest.main : app.shirtColor);
    r(0, 8, 4, 1, chest ? chest.hi : app.shirtColor);
    r(0, 12, 4, 8, app.skinTone);

    // Right arm (viewer right)
    r(12, 8, 4, 4, chest ? chest.main : app.shirtColor);
    r(12, 8, 4, 1, chest ? chest.hi : app.shirtColor);
    r(12, 12, 4, 8, app.skinTone);

    // Legs
    r(4, 20, 4, 11, app.pantsColor);
    r(8, 20, 4, 11, app.pantsColor);
    if (legs) {
      r(3.6, 20, 8.8, 3, legs.dark);
      r(3.6, 22, 4, 7, legs.main);
      r(8.4, 22, 4, 7, legs.main);
      r(4, 22, 1.2, 6, legs.hi);
      r(9, 22, 1.2, 6, legs.hi);
    }

    // Boots
    if (boots) {
      r(3.5, 27, 4.4, 4, boots.main);
      r(8.1, 27, 4.4, 4, boots.main);
      r(3.5, 27, 4.4, 1, boots.hi);
      r(8.1, 27, 4.4, 1, boots.hi);
      r(3.5, 30, 4.4, 1, boots.dark);
      r(8.1, 30, 4.4, 1, boots.dark);
    } else {
      r(4, 29, 4, 2, '#5c534e');
      r(8, 29, 4, 2, '#5c534e');
    }

    // Subtle wooden shield held on offhand side when shield or item is equipped
    const heldItem = snap.inventory[snap.selectedSlot];
    if (heldItem?.id === 'shield' || snap.defense >= 4) {
      r(11.5, 13, 3.8, 7.5, '#7c5533');
      r(11.5, 13, 3.8, 1, '#9ca3af');
      r(11.5, 19.5, 3.8, 1, '#9ca3af');
      r(12.2, 14, 2.4, 5.5, '#a47148');
    }
  }, [snap.appearance, snap.armor, snap.defense, snap.inventory, snap.selectedSlot]);

  return (
    <canvas
      ref={canvasRef}
      width={108}
      height={146}
      className="w-full h-full block"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

/** Faint classic silhouette icons for empty armor & shield slots. */
function ArmorSilhouette({ slot }: { slot: ArmorSlot | 'shield' }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="w-6 h-6 opacity-30 pointer-events-none"
      style={{ imageRendering: 'pixelated' }}
      fill="#373737"
    >
      {slot === 'helmet' && (
        <path d="M3 4h10v7h-2V7H5v4H3V4zM4 3h8v1H4V3z" />
      )}
      {slot === 'chestplate' && (
        <path d="M2 3h4v2h4V3h4v4h-2v6H4V7H2V3z" />
      )}
      {slot === 'leggings' && (
        <path d="M3 3h10v4h-2v6H9V7H7v6H5V7H3V3z" />
      )}
      {slot === 'boots' && (
        <path d="M3 5h3v5h1v2H2v-2h1V5zm7 0h3v5h1v2H9v-2h1V5z" />
      )}
      {slot === 'shield' && (
        <path d="M3 2h10v8l-5 4-5-4V2zm2 2v5l3 2.4L11 9V4H5z" />
      )}
    </svg>
  );
}

export function InventoryModal({
  snap,
  nearTable,
  onClose,
  onCraft,
  onCreativeGive,
  onCreativeClearSlot,
  onSlotClick,
  onMoveSlot,
  onSortBackpack,
  onDropSlot,
  onUnequipArmor,
  onEquipArmorFromDrag,
}: InventoryModalProps) {
  // Tab matches screenshot: 'inventory' (chest), 'craft' (green book / recipes), 'creative' (book + table / catalog)
  const [activeTab, setActiveTab] = useState<'inventory' | 'craft' | 'creative'>(
    snap.mode === 'creative' ? 'creative' : 'inventory'
  );
  const [showHelp, setShowHelp] = useState(false);
  const [cat, setCat] = useState<'all' | Recipe['category']>('all');
  const [creativeCat, setCreativeCat] = useState<'all' | ItemDef['category']>('all');
  const [onlyCraftable, setOnlyCraftable] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(RECIPES[0]?.id ?? 'planks');
  const [craftAlert, setCraftAlert] = useState<string | null>(null);

  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [splitMode, setSplitMode] = useState(false);
  const [dragState, setDragState] = useState<{
    sourceKind: 'slot' | 'creative';
    fromIdx?: number;
    creativeItemId?: string;
    x: number;
    y: number;
    moved: boolean;
    split: boolean;
  } | null>(null);
  const dragRef = useRef(dragState);
  dragRef.current = dragState;
  const lastTapRef = useRef<{ idx: number; at: number } | null>(null);
  const suppressCreativeClickRef = useRef(false);

  const selectedSlotRef = useRef(selectedSlot);
  selectedSlotRef.current = selectedSlot;
  const splitModeRef = useRef(splitMode);
  splitModeRef.current = splitMode;
  const inventoryRef = useRef(snap.inventory);
  inventoryRef.current = snap.inventory;
  const onMoveSlotRef = useRef(onMoveSlot);
  onMoveSlotRef.current = onMoveSlot;
  const onSlotClickRef = useRef(onSlotClick);
  onSlotClickRef.current = onSlotClick;
  const onCreativeGiveRef = useRef(onCreativeGive);
  onCreativeGiveRef.current = onCreativeGive;
  const onEquipArmorFromDragRef = useRef(onEquipArmorFromDrag);
  onEquipArmorFromDragRef.current = onEquipArmorFromDrag;

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      if (cur.sourceKind === 'slot') {
        if (cur.fromIdx === undefined || !inventoryRef.current[cur.fromIdx]) return;
      } else if (!cur.creativeItemId) {
        return;
      }
      if (!cur.moved) {
        const dx = e.clientX - cur.x;
        const dy = e.clientY - cur.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 6) return;
        const isWearable = Boolean(cur.creativeItemId && ITEM_DEFS[cur.creativeItemId]?.armorSlot);
        if (
          cur.sourceKind === 'creative' &&
          !isWearable &&
          e.pointerType === 'touch' &&
          Math.abs(dy) > Math.abs(dx) * 1.35
        ) {
          // User is scrolling the catalog list vertically -> abort drag cleanly so scroll proceeds
          setDragState(null);
          return;
        }
      }
      setDragState({ ...cur, x: e.clientX, y: e.clientY, moved: true });
    };

    const onTouchMove = (e: TouchEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const isWearable = Boolean(cur.creativeItemId && ITEM_DEFS[cur.creativeItemId]?.armorSlot);
      if (cur.sourceKind === 'slot' || isWearable || cur.moved) {
        if (e.cancelable) e.preventDefault();
      }
    };

    const findDropElement = <T extends HTMLElement>(
      selector: string,
      clientX: number,
      clientY: number,
      pad = 10
    ): T | null => {
      const direct = document.elementFromPoint(clientX, clientY)?.closest(selector) as T | null;
      if (direct) return direct;
      const nodes = Array.from(document.querySelectorAll(selector)) as T[];
      let best: T | null = null;
      let bestDist = Infinity;
      for (const node of nodes) {
        const rect = node.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;
        if (
          clientX >= rect.left - pad &&
          clientX <= rect.right + pad &&
          clientY >= rect.top - pad &&
          clientY <= rect.bottom + pad
        ) {
          const cx = (rect.left + rect.right) / 2;
          const cy = (rect.top + rect.bottom) / 2;
          const d = Math.hypot(clientX - cx, clientY - cy);
          if (d < bestDist) {
            bestDist = d;
            best = node;
          }
        }
      }
      return best;
    };

    const onCancel = () => {
      if (dragRef.current) setDragState(null);
    };

    const onUp = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      setDragState(null);
      const curSelected = selectedSlotRef.current;
      const curSplit = splitModeRef.current;
      const inv = inventoryRef.current;

      if (cur.moved) {
        if (cur.sourceKind === 'creative') {
          suppressCreativeClickRef.current = true;
          window.setTimeout(() => {
            suppressCreativeClickRef.current = false;
          }, 80);
        }
        const armorEl = findDropElement<HTMLElement>('[data-armor-slot]', e.clientX, e.clientY, 12);
        if (armorEl) {
          const targetSlot = armorEl.dataset.armorSlot as ArmorSlot | undefined;
          if (targetSlot) {
            onEquipArmorFromDragRef.current?.(targetSlot, {
              fromSlotIdx: cur.sourceKind === 'slot' ? cur.fromIdx : null,
              creativeItemId: cur.sourceKind === 'creative' ? cur.creativeItemId : null,
            });
            setSelectedSlot(null);
            return;
          }
        }
        const slotEl = findDropElement<HTMLElement>('[data-inv-slot]', e.clientX, e.clientY, 5);
        if (slotEl) {
          const toIdx = Number(slotEl.dataset.invSlot);
          if (!Number.isNaN(toIdx)) {
            if (cur.sourceKind === 'slot' && cur.fromIdx !== undefined && toIdx !== cur.fromIdx) {
              onMoveSlotRef.current(cur.fromIdx, toIdx, cur.split || curSplit);
              setSelectedSlot(null);
              return;
            }
            if (cur.sourceKind === 'creative' && cur.creativeItemId) {
              onCreativeGiveRef.current?.(cur.creativeItemId, false, toIdx);
              setSelectedSlot(null);
              return;
            }
          }
        }
        return;
      }

      if (cur.sourceKind === 'creative' || cur.fromIdx === undefined) return;

      const idx = cur.fromIdx;
      const now = performance.now();
      const item = inv[idx];

      if (curSelected !== null && curSelected !== idx) {
        onMoveSlotRef.current(curSelected, idx, curSplit || cur.split);
        setSelectedSlot(null);
        lastTapRef.current = null;
        return;
      }

      const isDoubleTap =
        lastTapRef.current !== null &&
        lastTapRef.current.idx === idx &&
        now - lastTapRef.current.at < 320;
      if (e.shiftKey || isDoubleTap) {
        lastTapRef.current = null;
        setSelectedSlot(null);
        if (item) onSlotClickRef.current(idx);
        return;
      }
      lastTapRef.current = { idx, at: now };
      if (curSelected === idx) setSelectedSlot(null);
      else if (item) setSelectedSlot(idx);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, []);

  const tableAccess = nearTable || snap.mode === 'creative';
  const q = query.trim().toLowerCase();
  const visibleRecipes = useMemo(
    () =>
      RECIPES.filter((r) => {
        if (cat !== 'all' && r.category !== cat) return false;
        if (onlyCraftable && !canCraft(snap.inventory, r, tableAccess)) return false;
        if (q) {
          const outName = (ITEM_DEFS[r.output.id]?.name ?? r.output.id).toLowerCase();
          const ingMatch = r.ingredients.some((i) =>
            (ITEM_DEFS[i.id]?.name ?? i.id).toLowerCase().includes(q)
          );
          if (!outName.includes(q) && !ingMatch) return false;
        }
        return true;
      }),
    [cat, onlyCraftable, q, snap.inventory, tableAccess]
  );

  const allItems = useMemo(() => Object.values(ITEM_DEFS), []);
  const visibleCreativeItems = useMemo(
    () =>
      allItems.filter((def) => {
        if (creativeCat !== 'all' && def.category !== creativeCat) return false;
        if (q) return def.name.toLowerCase().includes(q) || def.id.toLowerCase().includes(q);
        return true;
      }),
    [allItems, creativeCat, q]
  );

  const activeRecipe = useMemo(
    () => RECIPES.find((r) => r.id === selectedRecipeId) ?? visibleRecipes[0] ?? RECIPES[0],
    [selectedRecipeId, visibleRecipes]
  );
  const tablePreview = useMemo(
    () =>
      activeRecipe
        ? buildCraftingTablePlacement(
            snap.inventory,
            activeRecipe,
            tableAccess,
            (id) => ITEM_DEFS[id]?.name ?? id
          )
        : null,
    [activeRecipe, snap.inventory, tableAccess]
  );

  const handleRecipeClick = (r: Recipe) => {
    setSelectedRecipeId(r.id);
    const preview = buildCraftingTablePlacement(
      snap.inventory,
      r,
      tableAccess,
      (id) => ITEM_DEFS[id]?.name ?? id
    );
    if (preview.canCraftNow) {
      setCraftAlert(null);
      onCraft(r.id);
    } else {
      setCraftAlert(preview.warningText ?? 'Thiếu nguyên liệu để chế tạo!');
      onCraft(r.id);
    }
  };

  const activeDragItem =
    dragState?.moved
      ? dragState.sourceKind === 'slot' && dragState.fromIdx !== undefined
        ? snap.inventory[dragState.fromIdx]
        : dragState.sourceKind === 'creative' && dragState.creativeItemId
          ? { id: dragState.creativeItemId, count: 1 }
          : null
      : null;
  const dragArmorTarget = activeDragItem ? ITEM_DEFS[activeDragItem.id]?.armorSlot ?? null : null;
  const selectedItem = selectedSlot !== null ? snap.inventory[selectedSlot] : null;

  const renderClassicSlot = (slotIdx: number, isHotbar: boolean) => {
    const item = snap.inventory[slotIdx];
    const isSelected = selectedSlot === slotIdx;
    const isDraggingFrom = dragState?.moved && dragState.sourceKind === 'slot' && dragState.fromIdx === slotIdx;
    const isActiveHotbar = isHotbar && slotIdx === snap.selectedSlot;

    return (
      <button
        key={slotIdx}
        type="button"
        data-inv-slot={slotIdx}
        onPointerDown={(e) => {
          if (e.button === 2) {
            e.preventDefault();
            if (selectedSlot !== null && selectedSlot !== slotIdx) {
              onMoveSlot(selectedSlot, slotIdx, true);
              setSelectedSlot(null);
            } else if (item && item.count > 1) {
              setSelectedSlot(slotIdx);
              setSplitMode(true);
            }
            return;
          }
          if (!item && selectedSlot === null) return;
          e.preventDefault();
          setDragState({
            sourceKind: 'slot',
            fromIdx: slotIdx,
            x: e.clientX,
            y: e.clientY,
            moved: false,
            split: false,
          });
        }}
        onContextMenu={(e) => e.preventDefault()}
        title={
          item
            ? `${ITEM_DEFS[item.id]?.name ?? item.id} (${item.count})`
            : isHotbar
              ? `Ô nhanh ${slotIdx + 1}`
              : 'Ô trống'
        }
        className={`aspect-square flex items-center justify-center relative cursor-pointer touch-none select-none bg-[#8b8b8b] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-b-2 border-r-2 border-b-white border-r-white hover:bg-[#9c9c9c] ${
          isActiveHotbar ? 'ring-2 ring-inset ring-white/80' : ''
        } ${isSelected ? 'ring-2 ring-inset ring-[#fde047] bg-[#a3a3a3] z-10' : ''} ${
          isDraggingFrom ? 'opacity-40' : ''
        }`}
      >
        {item && (
          <>
            <ItemIcon itemId={item.id} size={28} />
            {item.count > 1 && (
              <span
                className="absolute bottom-0 right-0.5 text-[11px] font-bold text-white tabular-nums leading-none pointer-events-none"
                style={{ textShadow: '1.5px 1.5px 0 #2b2b2b' }}
              >
                {item.count}
              </span>
            )}
          </>
        )}
      </button>
    );
  };

  return (
    <div
      data-testid="inventory-modal"
      className="fixed inset-0 z-30 flex items-center justify-center p-2 sm:p-4 bg-black/55"
    >
      <div
        className={`flex flex-col items-end w-full max-h-[95dvh] select-none ${
          activeTab === 'creative' && snap.mode === 'creative'
            ? 'max-w-[820px]'
            : 'max-w-[492px]'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Túi đồ và chế tạo"
      >
        {/* Top-right classic dark protruding tab bar (matching screenshot exactly!) */}
        <div className="flex items-stretch bg-[#5e5e5e] border-t-2 border-l-2 border-r-2 border-black px-1.5 pt-1.5 pb-1 gap-1 shadow-[inset_2px_2px_0_#7d7d7d,inset_-2px_0_0_#373737] z-10 -mb-[2px]">
          {/* Tab 1: Green Recipe Book */}
          <button
            type="button"
            data-testid="inv-tab-recipes"
            onClick={() => setActiveTab((t) => (t === 'craft' ? 'inventory' : 'craft'))}
            title="Sách công thức & Chế tạo"
            className={`w-10 h-9 flex items-center justify-center border-t-2 border-l-2 border-b-2 border-r-2 cursor-pointer ${
              activeTab === 'craft'
                ? 'bg-[#c6c6c6] border-t-white border-l-white border-b-[#555555] border-r-[#555555]'
                : 'bg-[#8b8b8b] border-t-[#373737] border-l-[#373737] border-b-[#d4d4d4] border-r-[#d4d4d4] hover:bg-[#9c9c9c]'
            }`}
          >
            <svg viewBox="0 0 16 16" className="w-6 h-6" style={{ imageRendering: 'pixelated' }}>
              <rect x="1" y="3" width="14" height="10" fill="#2f8527" />
              <rect x="2" y="4" width="5" height="8" fill="#faf4e8" />
              <rect x="9" y="4" width="5" height="8" fill="#faf4e8" />
              <rect x="7" y="4" width="2" height="8" fill="#4f9d3a" />
            </svg>
          </button>

          {/* Tab 2: Book + Crafting / Creative Catalog */}
          <button
            type="button"
            data-testid="inv-tab-catalog"
            onClick={() =>
              setActiveTab((t) =>
                snap.mode === 'creative'
                  ? t === 'creative'
                    ? 'inventory'
                    : 'creative'
                  : t === 'craft'
                    ? 'inventory'
                    : 'craft'
              )
            }
            title={snap.mode === 'creative' ? `Tủ đồ Sáng tạo (${allItems.length} vật phẩm)` : 'Bàn chế tạo 3×3'}
            className={`relative w-10 h-9 flex items-center justify-center border-t-2 border-l-2 border-b-2 border-r-2 cursor-pointer ${
              activeTab === 'creative'
                ? 'bg-[#c6c6c6] border-t-white border-l-white border-b-[#555555] border-r-[#555555]'
                : 'bg-[#8b8b8b] border-t-[#373737] border-l-[#373737] border-b-[#d4d4d4] border-r-[#d4d4d4] hover:bg-[#9c9c9c]'
            }`}
          >
            <svg viewBox="0 0 16 16" className="w-6 h-6" style={{ imageRendering: 'pixelated' }}>
              <rect x="6" y="4" width="8" height="9" fill="#8b5a2b" />
              <rect x="6" y="4" width="8" height="3" fill="#c69156" />
              <rect x="8" y="8" width="2" height="2" fill="#3a2312" />
              <polygon points="2,7 7,4 9,9 4,12" fill="#2f8527" />
              <polygon points="3,8 6,6 7,8 4,10" fill="#73d448" />
            </svg>
            {snap.mode === 'creative' && (
              <span className="absolute -top-1.5 -right-1.5 px-1 bg-[#d97706] text-white text-[8px] font-bold leading-tight border border-black tabular-nums">
                {allItems.length}
              </span>
            )}
          </button>

          {/* Tab 3: Chest / Main Inventory (matching active chest icon in screenshot!) */}
          <button
            type="button"
            data-testid="inv-tab-inventory"
            onClick={() => setActiveTab('inventory')}
            title="Túi đồ"
            className={`w-10 h-9 flex items-center justify-center border-t-2 border-l-2 border-b-2 border-r-2 cursor-pointer ${
              activeTab === 'inventory'
                ? 'bg-[#c6c6c6] border-t-white border-l-white border-b-[#555555] border-r-[#555555]'
                : 'bg-[#8b8b8b] border-t-[#373737] border-l-[#373737] border-b-[#d4d4d4] border-r-[#d4d4d4] hover:bg-[#9c9c9c]'
            }`}
          >
            <svg viewBox="0 0 16 16" className="w-6 h-6" style={{ imageRendering: 'pixelated' }}>
              <rect x="2" y="3" width="12" height="10" fill="#8b5a2b" />
              <rect x="2" y="3" width="12" height="4" fill="#c28b48" />
              <rect x="2" y="7" width="12" height="1" fill="#3a2312" />
              <rect x="7" y="6" width="2" height="3" fill="#e5e7eb" />
            </svg>
          </button>

          {/* Help button (?) */}
          <button
            type="button"
            onClick={() => setShowHelp((v) => !v)}
            title="Hướng dẫn"
            className="w-8 h-9 flex items-center justify-center font-bold text-base text-white hover:bg-white/15 cursor-pointer"
            style={{ textShadow: '1.5px 1.5px 0 #262626' }}
          >
            ?
          </button>

          {/* Close button (×) */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng túi đồ"
            className="w-8 h-9 flex items-center justify-center font-bold text-lg text-white hover:bg-red-600/70 cursor-pointer"
            style={{ textShadow: '1.5px 1.5px 0 #262626' }}
          >
            ×
          </button>
        </div>

        {/* Classic Light Gray Beveled Minecraft Window */}
        <div className="w-full bg-[#c6c6c6] border-2 border-black shadow-[inset_3px_3px_0_#ffffff,inset_-3px_-3px_0_#555555,0_14px_40px_rgba(0,0,0,0.65)] p-3 sm:p-3.5 overflow-y-auto flex flex-col gap-2.5">
          {showHelp && (
            <div className="px-2.5 py-1.5 bg-[#e6e2d8] border border-[#555555] text-[11px] text-[#262626] flex items-center justify-between gap-2">
              <span>
                Kéo thả / chạm 2 ô để đổi chỗ · Chạm đúp để mặc giáp / chuyển nhanh · Bấm biểu tượng Sách ở trên để chế tạo
                {snap.mode === 'creative' ? ' hoặc lấy đồ Sáng tạo' : ''}.
              </span>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                className="font-bold text-[#555] cursor-pointer"
              >
                ×
              </button>
            </div>
          )}

          {activeTab === 'creative' && snap.mode === 'creative' ? (
            <div
              data-testid="creative-split-layout"
              className="grid grid-cols-2 gap-2.5 min-h-0 flex-1 overflow-hidden"
            >
              {/* LEFT SIDE: Scrollable Creative Catalog */}
              <div
                data-testid="creative-catalog-panel"
                className="p-2 bg-[#b5b5b5] border-t-2 border-l-2 border-t-[#555555] border-l-[#555555] border-b-2 border-r-2 border-b-white border-r-white flex flex-col gap-1.5 min-h-0 overflow-hidden"
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-[#3f3f3f] shrink-0">
                  <span className="truncate">Tủ đồ ({visibleCreativeItems.length}/{allItems.length})</span>
                  <span className="text-[#92400e] shrink-0">Chạm / kéo vào ô</span>
                </div>
                <div className="flex items-center gap-0.5 overflow-x-auto pb-0.5 shrink-0">
                  {CREATIVE_CAT_LABELS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCreativeCat(c.id)}
                      className={`px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold border cursor-pointer shrink-0 whitespace-nowrap ${
                        creativeCat === c.id
                          ? 'bg-[#d97706] text-white border-[#78350f]'
                          : 'bg-[#d0d0d0] text-[#262626] border-[#666]'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Tìm đồ (${allItems.length})...`}
                  className="w-full px-2 py-1 text-[11px] bg-white text-[#1f1c17] border border-[#555555] outline-none shrink-0"
                />
                <div className="flex-1 min-h-[140px] max-h-[60dvh] overflow-y-auto grid grid-cols-5 sm:grid-cols-6 gap-0.5 content-start">
                  {visibleCreativeItems.map((def) => {
                    const targetEmpty =
                      selectedSlot !== null && !snap.inventory[selectedSlot] ? selectedSlot : null;
                    const isDraggingThis =
                      dragState?.moved &&
                      dragState.sourceKind === 'creative' &&
                      dragState.creativeItemId === def.id;
                    return (
                      <button
                        key={def.id}
                        type="button"
                        data-testid={`creative-item-${def.id}`}
                        onPointerDown={(e) => {
                          if (e.button === 2) return;
                          setDragState({
                            sourceKind: 'creative',
                            creativeItemId: def.id,
                            x: e.clientX,
                            y: e.clientY,
                            moved: false,
                            split: false,
                          });
                        }}
                        onClick={() => {
                          if (suppressCreativeClickRef.current) return;
                          onCreativeGive?.(def.id, false, targetEmpty);
                        }}
                        title={`Chạm lấy hoặc kéo ${def.name} vào Đầu / Thân / Chân / Giày-Tay`}
                        className={`aspect-square bg-[#8b8b8b] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-b-2 border-r-2 border-b-white border-r-white flex items-center justify-center hover:bg-[#9c9c9c] cursor-pointer ${
                          def.armorSlot ? 'touch-none' : 'touch-pan-y'
                        } select-none ${
                          isDraggingThis ? 'opacity-45' : ''
                        }`}
                      >
                        <ItemIcon itemId={def.id} size={22} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT SIDE: Player Armor Strip + Backpack + Hotbar */}
              <div
                data-testid="creative-inventory-panel"
                className="p-2 bg-[#b5b5b5] border-t-2 border-l-2 border-t-[#555555] border-l-[#555555] border-b-2 border-r-2 border-b-white border-r-white flex flex-col gap-1.5 min-h-0 overflow-y-auto"
              >
                <div className="flex items-center justify-between gap-1 shrink-0">
                  <span className="text-[10px] font-bold text-[#3f3f3f]">Túi đồ &amp; Giáp</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setSplitMode((v) => !v)}
                      title="Chia đôi chồng đồ"
                      className={`px-1.5 py-0.5 text-[10px] font-bold border cursor-pointer flex items-center ${
                        splitMode
                          ? 'bg-[#6aa84f] text-white border-[#3b6626]'
                          : 'bg-[#d0d0d0] text-[#262626] border-[#666]'
                      }`}
                    >
                      <Scissors className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSlot(null);
                        onSortBackpack();
                      }}
                      title="Sắp xếp túi đồ"
                      className="px-1.5 py-0.5 text-[10px] font-bold bg-[#d0d0d0] text-[#262626] border border-[#666] cursor-pointer flex items-center"
                    >
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Compact horizontal 4 Armor slots (Head / Body / Legs / Feet-Hands drop targets) */}
                <div className="sticky top-0 z-10 bg-[#b5b5b5] pb-1 border-b border-[#8c8c8c] grid grid-cols-4 gap-1 shrink-0" data-testid="creative-armor-slots">
                  {ARMOR_SLOTS.map(({ slot, label }) => {
                    const eq = snap.armor[slot];
                    const isDropMatch = dragArmorTarget === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        data-armor-slot={slot}
                        data-testid={`armor-slot-${slot}`}
                        onClick={() => {
                          if (
                            selectedSlot !== null &&
                            snap.inventory[selectedSlot] &&
                            ITEM_DEFS[snap.inventory[selectedSlot]!.id]?.armorSlot === slot
                          ) {
                            onEquipArmorFromDrag?.(slot, { fromSlotIdx: selectedSlot });
                            setSelectedSlot(null);
                          } else if (eq) {
                            onUnequipArmor(slot);
                          }
                        }}
                        title={eq ? `Tháo ${ITEM_DEFS[eq.id]?.name}` : `Kéo đồ vào ô ${label}`}
                        className={`h-10 flex flex-col items-center justify-center gap-0.5 bg-[#8b8b8b] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-b-2 border-r-2 border-b-white border-r-white cursor-pointer hover:bg-[#9c9c9c] touch-none select-none ${
                          isDropMatch ? 'ring-2 ring-[#4ade80] bg-[#7aa37a]' : ''
                        }`}
                      >
                        {eq ? (
                          <ItemIcon itemId={eq.id} size={22} />
                        ) : (
                          <>
                            <ArmorSilhouette slot={slot} />
                            <span className="text-[8px] font-bold text-[#262626] leading-none pointer-events-none">
                              {label}
                            </span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Selected item quick actions */}
                {selectedItem && selectedSlot !== null && (
                  <div className="px-1.5 py-1 bg-[#d8d8d8] border border-[#555555] flex items-center justify-between gap-1 flex-wrap shrink-0">
                    <span className="text-[10px] font-bold text-[#1f1c17] truncate">
                      {ITEM_DEFS[selectedItem.id]?.name ?? selectedItem.id} ×{selectedItem.count}
                    </span>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          onSlotClick(selectedSlot);
                          setSelectedSlot(null);
                        }}
                        className="px-1.5 py-0.5 text-[9px] font-bold bg-[#a8a8a8] border border-[#444] text-[#111] cursor-pointer"
                      >
                        {ITEM_DEFS[selectedItem.id]?.armorSlot ? 'Mặc' : selectedSlot < 9 ? 'Cất' : 'Cầm'}
                      </button>
                      {onCreativeClearSlot && (
                        <button
                          type="button"
                          onClick={() => {
                            onCreativeClearSlot(selectedSlot);
                            setSelectedSlot(null);
                          }}
                          className="px-1.5 py-0.5 text-[9px] font-bold bg-[#525252] border border-black text-white cursor-pointer"
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Backpack 9x3 */}
                <div className="grid grid-cols-9 gap-[2px] shrink-0" data-testid="inv-main-grid">
                  {snap.inventory.slice(9, 36).map((_, i) => renderClassicSlot(i + 9, false))}
                </div>

                {/* Hotbar 9x1 */}
                <div className="text-[9px] font-bold text-[#3f3f3f] mt-0.5 shrink-0">Thanh nhanh</div>
                <div className="grid grid-cols-9 gap-[2px] shrink-0" data-testid="inv-hotbar-grid">
                  {snap.inventory.slice(0, 9).map((_, idx) => renderClassicSlot(idx, true))}
                </div>
              </div>
            </div>
          ) : (
            <>
          {/* Upper Classic Inventory Panel: Armor + Black Doll Preview + Offhand + 2x2 Crafting */}
          <div className="flex items-stretch gap-2.5">
            {/* Left vertical column: 4 Armor slots (Head / Body / Legs / Feet-Hands drop targets) */}
            <div className="flex flex-col gap-1 shrink-0 w-[42px] sm:w-[46px]" data-testid="inventory-armor-slots">
              {ARMOR_SLOTS.map(({ slot, label }) => {
                const eq = snap.armor[slot];
                const isDropMatch = dragArmorTarget === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    data-armor-slot={slot}
                    data-testid={`armor-slot-${slot}`}
                    onClick={() => {
                      if (
                        selectedSlot !== null &&
                        snap.inventory[selectedSlot] &&
                        ITEM_DEFS[snap.inventory[selectedSlot]!.id]?.armorSlot === slot
                      ) {
                        onEquipArmorFromDrag?.(slot, { fromSlotIdx: selectedSlot });
                        setSelectedSlot(null);
                      } else if (eq) {
                        onUnequipArmor(slot);
                      }
                    }}
                    title={eq ? `Tháo ${ITEM_DEFS[eq.id]?.name}` : `Kéo đồ vào ô ${label}`}
                    className={`aspect-square flex flex-col items-center justify-center bg-[#8b8b8b] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-b-2 border-r-2 border-b-white border-r-white cursor-pointer hover:bg-[#9c9c9c] touch-none select-none ${
                      isDropMatch ? 'ring-2 ring-[#4ade80] bg-[#7aa37a]' : ''
                    }`}
                  >
                    {eq ? <ItemIcon itemId={eq.id} size={26} /> : <ArmorSilhouette slot={slot} />}
                  </button>
                );
              })}
            </div>

            {/* Solid Black Live Character Preview Box */}
            <div
              data-testid="inventory-player-preview"
              className="w-[106px] sm:w-[122px] bg-black border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-b-2 border-r-2 border-b-white border-r-white flex items-center justify-center overflow-hidden shrink-0"
            >
              <ClassicPlayerPreview snap={snap} />
            </div>

            {/* Bottom-aligned Offhand / Shield slot + Right 2x2 Crafting Section */}
            <div className="flex-1 flex flex-col justify-between min-w-0">
              {/* Top: Classic "Crafting" label + 2x2 grid + arrow + output slot */}
              <div className="flex flex-col items-start pl-1 sm:pl-3 pt-1">
                <span className="text-[13px] font-bold text-[#404040] mb-1 tracking-wide">
                  Crafting
                </span>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {/* 2x2 Crafting Grid (auto-shows first 4 ingredients of selected recipe!) */}
                  <div className="grid grid-cols-2 gap-0.5">
                    {[0, 1, 2, 3].map((cellIdx) => {
                      const cell = tablePreview?.slots[cellIdx] ?? null;
                      return (
                        <button
                          key={cellIdx}
                          type="button"
                          onClick={() => setActiveTab('craft')}
                          title={
                            cell
                              ? `${ITEM_DEFS[cell.itemId]?.name ?? cell.itemId}`
                              : 'Bấm để mở sổ công thức'
                          }
                          className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] bg-[#8b8b8b] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-b-2 border-r-2 border-b-white border-r-white flex items-center justify-center cursor-pointer hover:bg-[#9c9c9c]"
                        >
                          {cell && <ItemIcon itemId={cell.itemId} size={24} />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Classic pixel gray arrow */}
                  <svg viewBox="0 0 22 14" className="w-5 h-4 shrink-0" style={{ imageRendering: 'pixelated' }}>
                    <path d="M0 5h13V1l9 6-9 6V9H0V5z" fill="#8b8b8b" />
                  </svg>

                  {/* Single Output Slot */}
                  <button
                    type="button"
                    data-testid="inv-quick-craft-output"
                    onClick={() => {
                      if (activeRecipe && tablePreview?.canCraftNow) onCraft(activeRecipe.id);
                      else setActiveTab('craft');
                    }}
                    title={
                      activeRecipe
                        ? `Chế tạo ${ITEM_DEFS[activeRecipe.output.id]?.name ?? activeRecipe.output.id}`
                        : 'Ô thành phẩm'
                    }
                    className={`w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] bg-[#8b8b8b] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-b-2 border-r-2 border-b-white border-r-white flex items-center justify-center cursor-pointer relative ${
                      tablePreview?.canCraftNow ? 'hover:bg-[#9c9c9c]' : 'opacity-80'
                    }`}
                  >
                    {activeRecipe && tablePreview?.canCraftNow && (
                      <>
                        <ItemIcon itemId={activeRecipe.output.id} size={26} />
                        {activeRecipe.output.count > 1 && (
                          <span
                            className="absolute bottom-0 right-0.5 text-[10px] font-bold text-white"
                            style={{ textShadow: '1px 1px 0 #2b2b2b' }}
                          >
                            {activeRecipe.output.count}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Bottom row: Dedicated Shield / Offhand slot matching screenshot placement */}
              <div className="flex items-end justify-between gap-2 mt-2">
                <div
                  title="Ô khiên / tay phụ"
                  className="w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] bg-[#8b8b8b] border-t-2 border-l-2 border-t-[#373737] border-l-[#373737] border-b-2 border-r-2 border-b-white border-r-white flex items-center justify-center"
                >
                  <ArmorSilhouette slot="shield" />
                </div>

                {/* Compact utility controls (split & sort) */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSplitMode((v) => !v)}
                    title="Chia đôi chồng đồ"
                    className={`px-1.5 py-1 text-[10px] font-bold border-t-2 border-l-2 border-b-2 border-r-2 cursor-pointer flex items-center gap-0.5 ${
                      splitMode
                        ? 'bg-[#6aa84f] text-white border-t-[#a9e08d] border-l-[#a9e08d] border-b-[#3b6626] border-r-[#3b6626]'
                        : 'bg-[#a8a8a8] text-[#262626] border-t-white border-l-white border-b-[#555555] border-r-[#555555]'
                    }`}
                  >
                    <Scissors className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSlot(null);
                      onSortBackpack();
                    }}
                    title="Sắp xếp túi đồ"
                    className="px-1.5 py-1 text-[10px] font-bold bg-[#a8a8a8] text-[#262626] border-t-2 border-l-2 border-t-white border-l-white border-b-2 border-r-2 border-b-[#555555] border-r-[#555555] cursor-pointer flex items-center gap-0.5 hover:bg-[#b8b8b8]"
                  >
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Expandable Recipe Book / 3x3 Crafting Table OR Creative Catalog when its tab is clicked */}
          {activeTab === 'craft' && (
            <div
              data-testid="crafting-table-grid-panel"
              className="p-2 bg-[#b5b5b5] border-t-2 border-l-2 border-t-[#555555] border-l-[#555555] border-b-2 border-r-2 border-b-white border-r-white flex flex-col gap-1.5"
            >
              {activeRecipe && tablePreview && (
                <div className="flex items-center justify-between gap-2 flex-wrap bg-[#c6c6c6] p-1.5 border border-[#555555]">
                  <div
                    data-testid="crafting-table-3x3"
                    className="grid grid-cols-3 gap-0.5 bg-[#6e6e6e] p-0.5"
                  >
                    {tablePreview.slots.map((cell, idx) => (
                      <div
                        key={idx}
                        data-testid={`craft-grid-slot-${idx}`}
                        className={`w-7 h-7 flex items-center justify-center relative border ${
                          !cell
                            ? 'bg-[#8b8b8b] border-[#555]'
                            : cell.missing > 0
                              ? 'bg-[#e6c4c0] border-[#b91c1c]'
                              : 'bg-[#d8e8c8] border-[#3d6b24]'
                        }`}
                      >
                        {cell && (
                          <>
                            <div className={cell.missing > 0 ? 'opacity-50' : ''}>
                              <ItemIcon itemId={cell.itemId} size={18} />
                            </div>
                            {cell.missing > 0 && (
                              <span className="absolute -bottom-0.5 -right-0.5 px-0.5 bg-[#b91c1c] text-white text-[7px] font-bold">
                                -{cell.missing}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex-1 min-w-0 text-[10px] text-[#262626]">
                    <div className="font-bold truncate">
                      {ITEM_DEFS[activeRecipe.output.id]?.name ?? activeRecipe.output.id}
                    </div>
                    {craftAlert || tablePreview.warningText ? (
                      <div data-testid="craft-missing-alert" className="text-[#991b1b] font-semibold">
                        {craftAlert ?? tablePreview.warningText}
                      </div>
                    ) : (
                      <div className="text-[#2d5a16] font-semibold">Đủ nguyên liệu!</div>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="craft-table-submit"
                    onClick={() => handleRecipeClick(activeRecipe)}
                    className="px-2.5 py-1.5 text-[11px] font-bold bg-[#5a9c3f] text-white border-t-2 border-l-2 border-t-[#a5e084] border-l-[#a5e084] border-b-2 border-r-2 border-b-[#2d5c1c] border-r-[#2d5c1c] cursor-pointer"
                  >
                    Chế tạo
                  </button>
                </div>
              )}

              <div className="flex items-center gap-1 flex-wrap">
                {CAT_LABELS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCat(c.id)}
                    className={`px-1.5 py-0.5 text-[10px] font-bold border cursor-pointer ${
                      cat === c.id
                        ? 'bg-[#5a9c3f] text-white border-[#2d5c1c]'
                        : 'bg-[#d0d0d0] text-[#262626] border-[#666]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
                <label className="ml-auto flex items-center gap-1 text-[10px] font-semibold text-[#262626] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyCraftable}
                    onChange={(e) => setOnlyCraftable(e.target.checked)}
                  />
                  Đủ NL
                </label>
              </div>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm công thức..."
                className="w-full px-2 py-1 text-[11px] bg-white text-[#1f1c17] border border-[#555555] outline-none"
              />
              <div className="max-h-[146px] overflow-y-auto grid grid-cols-2 gap-1 pr-0.5">
                {visibleRecipes.map((r) => {
                  const ok = canCraft(snap.inventory, r, tableAccess);
                  const outDef = ITEM_DEFS[r.output.id];
                  return (
                    <button
                      key={r.id}
                      type="button"
                      data-testid={`recipe-card-${r.id}`}
                      onClick={() => handleRecipeClick(r)}
                      className={`flex items-center gap-1.5 p-1 text-left border cursor-pointer ${
                        ok
                          ? 'bg-[#dcdcdc] border-[#3d6b24] hover:bg-[#e8e8e8]'
                          : 'bg-[#a0a0a0] border-[#555555] opacity-85'
                      }`}
                    >
                      <ItemIcon itemId={r.output.id} size={22} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold text-[#1f1c17] truncate">
                          {outDef?.name ?? r.output.id}
                        </div>
                        <div className="text-[9px] text-[#3a3a3a] truncate">
                          {r.ingredients
                            .map((ing) => `${countItem(snap.inventory, ing.id)}/${ing.count}`)
                            .join(' · ')}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}



          {/* Selected item quick action bar (compact, appears only when an item is selected) */}
          {selectedItem && selectedSlot !== null && (
            <div className="px-2 py-1 bg-[#d8d8d8] border border-[#555555] flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 min-w-0">
                <ItemIcon itemId={selectedItem.id} size={18} />
                <span className="text-[11px] font-bold text-[#1f1c17] truncate">
                  {ITEM_DEFS[selectedItem.id]?.name ?? selectedItem.id} ×{selectedItem.count}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onSlotClick(selectedSlot);
                    setSelectedSlot(null);
                  }}
                  className="px-1.5 py-0.5 text-[10px] font-bold bg-[#a8a8a8] border border-[#444] text-[#111] cursor-pointer flex items-center gap-0.5"
                >
                  <ArrowDownToLine className="w-3 h-3" />
                  <span>{ITEM_DEFS[selectedItem.id]?.armorSlot ? 'Mặc' : selectedSlot < 9 ? 'Cất' : 'Cầm'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDropSlot(selectedSlot, true);
                    if (selectedItem.count <= 1) setSelectedSlot(null);
                  }}
                  className="px-1.5 py-0.5 text-[10px] font-bold bg-[#a8a8a8] border border-[#444] text-[#111] cursor-pointer flex items-center gap-0.5"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Vứt 1</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDropSlot(selectedSlot, false);
                    setSelectedSlot(null);
                  }}
                  className="px-1.5 py-0.5 text-[10px] font-bold bg-[#b91c1c] border border-[#450a0a] text-white cursor-pointer"
                >
                  Vứt
                </button>
                {snap.mode === 'creative' && onCreativeClearSlot && (
                  <button
                    type="button"
                    onClick={() => {
                      onCreativeClearSlot(selectedSlot);
                      setSelectedSlot(null);
                    }}
                    className="px-1.5 py-0.5 text-[10px] font-bold bg-[#525252] border border-black text-white cursor-pointer"
                  >
                    Xóa
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Classic 9x3 Main Inventory Grid (slots 9..35) */}
          <div className="grid grid-cols-9 gap-[2px] mt-0.5" data-testid="inv-main-grid">
            {snap.inventory.slice(9, 36).map((_, i) => renderClassicSlot(i + 9, false))}
          </div>

          {/* Classic 9x1 Hotbar Row (slots 0..8) separated by a crisp gap */}
          <div className="grid grid-cols-9 gap-[2px] mt-1.5" data-testid="inv-hotbar-grid">
            {snap.inventory.slice(0, 9).map((_, idx) => renderClassicSlot(idx, true))}
          </div>
            </>
          )}
        </div>
      </div>

      {/* Floating dragged item ghost */}
      {activeDragItem && dragState && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center justify-center drop-shadow-lg"
          style={{ left: dragState.x, top: dragState.y }}
        >
          <ItemIcon itemId={activeDragItem.id} size={36} />
          {activeDragItem.count > 1 && (
            <span
              className="absolute -bottom-1 -right-1 text-xs font-bold text-white tabular-nums"
              style={{ textShadow: '1.5px 1.5px 0 #262626' }}
            >
              {splitMode ? Math.ceil(activeDragItem.count / 2) : activeDragItem.count}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
