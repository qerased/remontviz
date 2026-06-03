import {
  IonChip,
  IonContent,
  IonHeader,
  IonLabel,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { useEffect, useMemo, useState } from 'react';

import { api, Category, Item, Room } from '../api';
import { EmptyState, ItemCard } from '../components';

export function CategoriesPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [activeCategory, setActiveCategory] = useState<number | undefined>();
  const [activeRoom, setActiveRoom] = useState<number | undefined>();
  const [search, setSearch] = useState('');

  async function load() {
    const [nextRooms, nextCategories, nextItems] = await Promise.all([
      api.rooms(),
      api.categories(),
      api.items({ category_id: activeCategory, room_id: activeRoom, search })
    ]);
    setRooms(nextRooms);
    setCategories(nextCategories);
    setItems(nextItems);
  }

  useEffect(() => {
    const id = window.setTimeout(() => load().catch(console.error), 150);
    return () => window.clearTimeout(id);
  }, [activeCategory, activeRoom, search]);

  const categoriesWithCounts = useMemo(() => {
    const counts = new Map<number, number>();
    items.forEach((item) => counts.set(item.category_id, (counts.get(item.category_id) ?? 0) + 1));
    return categories.map((category) => ({ category, count: counts.get(category.id) ?? 0 }));
  }, [categories, items]);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Категории</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonRefresher slot="fixed" onIonRefresh={(event) => load().finally(() => event.detail.complete())}>
          <IonRefresherContent />
        </IonRefresher>
        <main className="page-shell">
          <IonSearchbar
            value={search}
            debounce={150}
            placeholder="Поиск"
            onIonInput={(event) => setSearch(event.detail.value ?? '')}
          />

          <div className="chip-row">
            <IonChip color={!activeRoom ? 'primary' : 'medium'} onClick={() => setActiveRoom(undefined)}>
              <IonLabel>Все комнаты</IonLabel>
            </IonChip>
            {rooms.map((room) => (
              <IonChip
                key={room.id}
                color={activeRoom === room.id ? 'primary' : 'medium'}
                onClick={() => setActiveRoom(room.id)}
              >
                <IonLabel>{room.name}</IonLabel>
              </IonChip>
            ))}
          </div>

          <div className="chip-row">
            <IonChip color={!activeCategory ? 'primary' : 'medium'} onClick={() => setActiveCategory(undefined)}>
              <IonLabel>Все категории</IonLabel>
            </IonChip>
            {categoriesWithCounts.map(({ category, count }) => (
              <IonChip
                key={category.id}
                color={activeCategory === category.id ? 'primary' : 'medium'}
                onClick={() => setActiveCategory(category.id)}
              >
                <IonLabel>
                  {category.name}
                  {count ? ` · ${count}` : ''}
                </IonLabel>
              </IonChip>
            ))}
          </div>

          {items.length === 0 ? (
            <EmptyState text="Ничего не найдено." />
          ) : (
            <div className="item-grid">
              {items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </main>
      </IonContent>
    </IonPage>
  );
}
