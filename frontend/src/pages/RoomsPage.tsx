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
  IonToast,
  IonToolbar
} from '@ionic/react';
import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';

import { api, Category, Item, Room } from '../api';
import { EmptyState, ItemCard } from '../components';
import { money, sum } from '../format';

export function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [activeRoom, setActiveRoom] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function load() {
    try {
      setLoading(true);
      const [nextRooms, nextCategories, nextItems] = await Promise.all([
        api.rooms(),
        api.categories(),
        api.items(activeRoom ? { room_id: activeRoom } : {})
      ]);
      setRooms(nextRooms);
      setCategories(nextCategories);
      setItems(nextItems);
    } catch (error) {
      setToastMessage(error instanceof Error ? error.message : 'Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load().catch(console.error);
  }, [activeRoom]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<number, number>();
    items.forEach((item) => counts.set(item.category_id, (counts.get(item.category_id) ?? 0) + 1));
    return counts;
  }, [items]);

  async function runImport(file: File) {
    try {
      setImporting(true);
      const result = await api.uploadImportXlsx(file);
      await load();
      setToastMessage(`Импорт завершен: позиций ${result.items}, картинок ${result.images}`);
    } catch (error) {
      setToastMessage(error instanceof Error ? error.message : 'Импорт не удался');
    } finally {
      setImporting(false);
    }
  }

  async function onImportFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await runImport(file);
  }

  async function clearData() {
    const confirmed = window.confirm('Удалить все комнаты, категории, позиции и картинки?');
    if (!confirmed) return;
    try {
      const result = await api.clearData();
      await load();
      setToastMessage(`Удалено: позиций ${result.items}, картинок ${result.images}`);
    } catch (error) {
      setToastMessage(error instanceof Error ? error.message : 'Очистка не удалась');
    }
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Комнаты</IonTitle>
          <IonButtons slot="end">
            <IonButton fill="clear" href={api.exportUrl()} target="_blank">
              Экспорт
            </IonButton>
            <IonButton fill="clear" color="danger" onClick={clearData}>
              Очистить
            </IonButton>
            <IonButton disabled={importing} onClick={() => fileInputRef.current?.click()}>
              {importing ? 'Импорт...' : 'Импорт'}
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonRefresher slot="fixed" onIonRefresh={(event) => load().finally(() => event.detail.complete())}>
          <IonRefresherContent />
        </IonRefresher>
        <input
          ref={fileInputRef}
          className="hidden-file-input"
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={onImportFileChange}
        />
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
        <IonToast
          isOpen={Boolean(toastMessage)}
          message={toastMessage}
          duration={3500}
          onDidDismiss={() => setToastMessage('')}
        />
      </IonContent>
    </IonPage>
  );
}
