import { AccessoryItemDef, FoodItemDef } from '../types';

export const FOOD_ITEMS: FoodItemDef[] = [
  {
    id: 'snack_fish',
    name: 'Cá khô Khoa học',
    cost: 15,
    amount: 32,
    color: '#F59E0B',
    desc: 'Hồi +32% độ no. Kéo thả vào mèo trong Phòng Lab để cho ăn!'
  },
  {
    id: 'atomic_milk',
    name: 'Sữa Nguyên Tử',
    cost: 25,
    amount: 65,
    color: '#38BDF8',
    desc: 'Hồi +65% độ no và giúp mèo thêm hào hứng.'
  },
  {
    id: 'balanced_pate',
    name: 'Tiệc Pate Cân Bằng',
    cost: 40,
    amount: 100,
    color: '#F43F5E',
    desc: 'Hồi đầy 100% độ no và giúp tâm trạng vui vẻ.'
  }
];

export const HEAL_ITEMS = [
  {
    id: 'lab_rest',
    name: 'Gói Chăm Sóc Nhẹ',
    cost: 20,
    amount: 1,
    desc: 'Giảm 1 mức bị thương cho chú mèo.'
  },
  {
    id: 'neutralize_potion',
    name: 'Dung Dịch Hồi Phục Hoàn Toàn',
    cost: 35,
    amount: 3,
    desc: 'Chữa lành hoàn toàn mọi chấn thương để mèo khỏe mạnh trở lại.'
  }
] as const;

export const ACCESSORIES: AccessoryItemDef[] = [
  {
    id: 'flower_pin',
    name: 'Kẹp hoa cúc nhỏ',
    cost: 25,
    desc: 'Bông hoa cúc trắng nhụy vàng xinh xắn cài bên tai.',
    accentColor: '#FACC15'
  },
  {
    id: 'bow_red',
    name: 'Nơ đỏ xinh xắn',
    cost: 30,
    desc: 'Chiếc nơ đỏ nổi bật cài duyên dáng trên tai mèo.',
    accentColor: '#E11D48'
  },
  {
    id: 'scarf_lab',
    name: 'Khăn choàng cổ Lab',
    cost: 40,
    desc: 'Khăn choàng cổ xanh ấm áp cho những thí nghiệm nhiệt độ âm.',
    accentColor: '#0284C7'
  },
  {
    id: 'beanie_blue',
    name: 'Mũ len xanh ấm áp',
    cost: 45,
    desc: 'Chiếc mũ len đan mềm đội gọn giữa hai tai mèo.',
    accentColor: '#2563EB'
  },
  {
    id: 'lab_goggles',
    name: 'Kính bảo hộ thí nghiệm',
    cost: 50,
    desc: 'Kính bảo hộ an toàn đeo trên trán cực chuẩn nhà hóa học.',
    accentColor: '#0EA5E9'
  },
  {
    id: 'top_hat',
    name: 'Mũ chóp nhà bác học',
    cost: 65,
    desc: 'Mũ chóp cổ điển lịch lãm dành cho các nguyên tố quý tộc.',
    accentColor: '#334155'
  },
  {
    id: 'cape_hero',
    name: 'Áo choàng siêu anh hùng',
    cost: 80,
    desc: 'Áo choàng đỏ rực giúp chú mèo thật oai phong trong phòng thí nghiệm.',
    accentColor: '#DC2626'
  }
];

export const ACCESSORY_MAP: Record<string, AccessoryItemDef> = Object.fromEntries(
  ACCESSORIES.map((a) => [a.id, a])
);

export const FOOD_MAP: Record<string, FoodItemDef> = Object.fromEntries(
  FOOD_ITEMS.map((f) => [f.id, f])
);
