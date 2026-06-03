import {
  IonButton,
  IonButtons,
  IonChip,
  IonContent,
  IonHeader,
  IonLabel,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { useEffect, useMemo, useState } from 'react';

import { api, Category, Item, Room } from '../api';
import { EmptyState, ItemCard } from '../components';
import { money, sum } from '../format';

export function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [activeRoom, setActiveRoom] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    const [nextRooms, nextCategories, nextItems] = await Promise.all([
      api.rooms(),
      api.categories(),
      api.items(activeRoom ? { room_id: activeRoom } : {})
    ]);
    setRooms(nextRooms);
    setCategories(nextCategories);
    setItems(nextItems);
    setLoading(false);
  }

  useEffect(() => {
    load().catch(console.error);
  }, [activeRoom]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<number, number>();
    items.forEach((item) => counts.set(item.category_id, (counts.get(item.category_id) ?? 0) + 1));
    return counts;
  }, [items]);

  async function runImport() {
    await api.importXlsx();
    await load();
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Комнаты</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={runImport}>Импорт</IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonRefresher slot="fixed" onIonRefresh={(event) => load().finally(() => event.detail.complete())}>
          <IonRefresherContent />
        </IonRefresher>
        <main className="page-shell">
          <div className="summary-grid">
            <div className="summary-tile">
              <div className="summary-label">Всего</div>
              <div className="summary-value">{money(sum(items))}</div>
            </div>
            <div className="summary-tile">
              <div className="summary-label">Позиций</div>
              <div className="summary-value">{items.length}</div>
            </div>
            <div className="summary-tile">
              <div className="summary-label">Выбрано</div>
              <div className="summary-value">{items.filter((item) => item.is_selected).length}</div>
            </div>
          </div>

          <div className="chip-row">
            <IonChip color={!activeRoom ? 'primary' : 'medium'} onClick={() => setActiveRoom(undefined)}>
              <IonLabel>Все</IonLabel>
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

          <div className="section-title">Категории</div>
          <div className="chip-row">
            {categories
              .filter((category) => categoryCounts.has(category.id))
              .map((category) => (
                <IonChip key={category.id}>
                  <IonLabel>
                    {category.name} · {categoryCounts.get(category.id)}
                  </IonLabel>
                </IonChip>
              ))}
          </div>

          <div className="section-title">Позиции</div>
          {!loading && items.length === 0 ? (
            <EmptyState text="Пока нет позиций. Нажми «Импорт», чтобы загрузить data.xlsx." />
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
