import type { MenuItem, Order, OrderItem, PaymentMethod } from '../types';

export function createInitialMenu(): MenuItem[] {
  const base = [
    {
      id: 'dish-githeri',
      name: 'Githeri',
      category: 'Mains' as const,
      description: 'Slow-cooked maize and red beans with tomatoes, onions, and fresh dhania.',
      price: 60,
      initialStock: 60,
      soldCount: 2,
      imageUrl: '/src/assets/images/kenyan_githeri_1794905145815.jpg',
    },
    {
      id: 'dish-rice-beans',
      name: 'Rice & Beans',
      category: 'Mains' as const,
      description: 'Fluffy steamed white rice served with rich Kenyan red bean stew.',
      price: 70,
      initialStock: 55,
      soldCount: 2,
      imageUrl: '/src/assets/images/kenyan_rice_beans_1794905145455.jpg',
    },
    {
      id: 'dish-ugali-beef',
      name: 'Ugali & Beef',
      category: 'Mains' as const,
      description: 'Hot white ugali served with tender Kenyan beef stew and greens.',
      price: 120,
      initialStock: 45,
      soldCount: 3,
      imageUrl: '/src/assets/images/kenyan_ugali_beef_1794905145807.jpg',
    },
    {
      id: 'dish-ndengu',
      name: 'Ndengu (Green Grams)',
      category: 'Mains' as const,
      description: 'Hearty green grams stew simmered with tomatoes and mild spices.',
      price: 65,
      initialStock: 50,
      soldCount: 1,
      imageUrl: '/src/assets/images/kenyan_ndengu_1794905146842.jpg',
    },
    {
      id: 'dish-chapati',
      name: 'Chapati',
      category: 'Breads & Snacks' as const,
      description: 'Soft, flaky pan-griddled Kenyan flatbread.',
      price: 30,
      initialStock: 80,
      soldCount: 4,
      imageUrl: '/src/assets/images/kenyan_chapati_1794905146933.jpg',
    },
    {
      id: 'dish-mandazi',
      name: 'Mandazi (2 pcs)',
      category: 'Breads & Snacks' as const,
      description: 'Warm golden coastal fried dough lightly scented with cardamom.',
      price: 30,
      initialStock: 75,
      soldCount: 1,
      imageUrl: '/src/assets/images/kenyan_mandazi_1794905146768.jpg',
    },
    {
      id: 'dish-uji',
      name: 'Uji (Millet Porridge)',
      category: 'Drinks' as const,
      description: 'Hot, smooth wimbi millet porridge.',
      price: 40,
      initialStock: 65,
      soldCount: 1,
      imageUrl: '/src/assets/images/kenyan_uji_porridge_1794905147724.jpg',
    },
    {
      id: 'dish-chai',
      name: 'Kenyan Chai',
      category: 'Drinks' as const,
      description: 'Hot milky black tea brewed with fresh ginger and cardamom.',
      price: 30,
      initialStock: 90,
      soldCount: 3,
      imageUrl: '/src/assets/images/kenyan_chai_tea_1794905147857.jpg',
    },
  ];

  return base.map((item) => ({
    ...item,
    availableStock: Math.max(0, item.initialStock - item.soldCount),
  }));
}

export function createInitialOrders(menu: MenuItem[]): Order[] {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();

  const specs: Array<{
    ticketNumber: number;
    customerName: string;
    minsAgo: number;
    paymentMethod: PaymentMethod;
    orderStatus: Order['orderStatus'];
    items: Array<{ itemId: string; qty: number; ready: boolean }>;
  }> = [
    {
      ticketNumber: 105,
      customerName: 'Amara K.',
      minsAgo: 8,
      paymentMethod: 'M-Pesa',
      orderStatus: 'Preparing',
      items: [
        { itemId: 'dish-ugali-beef', qty: 1, ready: true },
        { itemId: 'dish-chai', qty: 1, ready: false },
      ],
    },
    {
      ticketNumber: 104,
      customerName: 'Grace M.',
      minsAgo: 35,
      paymentMethod: 'M-Pesa',
      orderStatus: 'Picked Up',
      items: [
        { itemId: 'dish-rice-beans', qty: 2, ready: true },
        { itemId: 'dish-chapati', qty: 2, ready: true },
      ],
    },
    {
      ticketNumber: 103,
      customerName: 'Brian K.',
      minsAgo: 62,
      paymentMethod: 'M-Pesa',
      orderStatus: 'Picked Up',
      items: [
        { itemId: 'dish-ugali-beef', qty: 2, ready: true },
        { itemId: 'dish-mandazi', qty: 1, ready: true },
      ],
    },
    {
      ticketNumber: 102,
      customerName: 'Faith W.',
      minsAgo: 90,
      paymentMethod: 'M-Pesa',
      orderStatus: 'Picked Up',
      items: [
        { itemId: 'dish-ndengu', qty: 1, ready: true },
        { itemId: 'dish-chapati', qty: 2, ready: true },
        { itemId: 'dish-uji', qty: 1, ready: true },
      ],
    },
    {
      ticketNumber: 101,
      customerName: 'Daniel O.',
      minsAgo: 120,
      paymentMethod: 'M-Pesa',
      orderStatus: 'Picked Up',
      items: [
        { itemId: 'dish-githeri', qty: 2, ready: true },
        { itemId: 'dish-chai', qty: 2, ready: true },
      ],
    },
  ];

  return specs.map((spec) => {
    const orderItems: OrderItem[] = [];
    let totalAmount = 0;
    for (const line of spec.items) {
      const dish = menu.find((m) => m.id === line.itemId);
      if (!dish) continue;
      totalAmount += dish.price * line.qty;
      orderItems.push({
        itemId: dish.id,
        name: dish.name,
        quantity: line.qty,
        unitPrice: dish.price,
        ready: line.ready,
      });
    }
    return {
      id: `ord-${spec.ticketNumber}`,
      ticketNumber: spec.ticketNumber,
      customerName: spec.customerName,
      items: orderItems,
      totalAmount,
      paymentMethod: spec.paymentMethod,
      paymentStatus: 'Confirmed',
      orderStatus: spec.orderStatus,
      createdAt: minsAgo(spec.minsAgo),
      readyAt: spec.orderStatus !== 'Preparing' ? minsAgo(Math.max(1, spec.minsAgo - 5)) : null,
      pickedUpAt: spec.orderStatus === 'Picked Up' ? minsAgo(Math.max(0, spec.minsAgo - 8)) : null,
    };
  });
}
