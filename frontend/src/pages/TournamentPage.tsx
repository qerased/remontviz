import {
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonPage,
  IonProgressBar,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToast,
  IonToolbar
} from '@ionic/react';
import { checkmarkCircleOutline, imageOutline, refreshOutline } from 'ionicons/icons';
import { useEffect, useMemo, useState } from 'react';

import { api, imageUrl, Item } from '../api';
import { EmptyState } from '../components';
import { money, sum } from '../format';

type Round = {
  key: string;
  roomId: number;
  categoryId: number;
  roomName: string;
  categoryName: string;
  items: Item[];
};

function buildRounds(items: Item[]): Round[] {
  const map = new Map<string, Round>();
  items.forEach((item) => {
    const key = `${item.room_id}:${item.category_id}`;
    const round = map.get(key);
    if (round) {
      round.items.push(item);
      return;
    }
    map.set(key, {
      key,
      roomId: item.room_id,
      categoryId: item.category_id,
      roomName: item.room.name,
      categoryName: item.category.name,
      items: [item]
    });
  });
  return [...map.values()]
    .filter((round) => round.items.length > 1 || round.items.some((item) => item.images.length > 0))
    .sort((a, b) => a.roomId - b.roomId || a.categoryId - b.categoryId);
}

export function TournamentPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  async function load() {
    const nextItems = await api.items();
    setItems(nextItems);
    setRoundIndex(0);
    setFinished(false);
  }

  useEffect(() => {
    load().catch((error) => setToastMessage(error instanceof Error ? error.message : 'Не удалось загрузить'));
  }, []);

  const rounds = useMemo(() => buildRounds(items), [items]);
  const currentRound = rounds[roundIndex];
  const selectedItems = useMemo(() => items.filter((item) => item.is_selected), [items]);
  const progress = rounds.length ? Math.min(roundIndex / rounds.length, 1) : 0;

  async function persistRound(selectedItemId: number | null) {
    if (!currentRound) return;
    setSaving(true);
    try {
      await Promise.all(
        currentRound.items.map((item) =>
          api.updateItem(item.id, { is_selected: selectedItemId !== null && item.id === selectedItemId })
        )
      );
      setItems((current) =>
        current.map((item) =>
          item.room_id === currentRound.roomId && item.category_id === currentRound.categoryId
            ? { ...item, is_selected: selectedItemId !== null && item.id === selectedItemId }
            : item
        )
      );
      if (roundIndex + 1 >= rounds.length) {
        setFinished(true);
      } else {
        setRoundIndex((index) => index + 1);
      }
    } catch (error) {
      setToastMessage(error instanceof Error ? error.message : 'Не удалось сохранить выбор');
    } finally {
      setSaving(false);
    }
  }

  function restart() {
    setRoundIndex(0);
    setFinished(false);
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Турнир</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={restart}>
              <IonIcon icon={refreshOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonRefresher slot="fixed" onIonRefresh={(event) => load().finally(() => event.detail.complete())}>
          <IonRefresherContent />
        </IonRefresher>
        <main className="page-shell">
          {rounds.length === 0 ? (
            <EmptyState text="Нет категорий для выбора. Импортируй или добавь позиции." />
          ) : finished || !currentRound ? (
            <>
              <div className="summary-grid">
                <div className="summary-tile">
                  <div className="summary-label">Выбрано</div>
                  <div className="summary-value">{selectedItems.length}</div>
                </div>
                <div className="summary-tile">
                  <div className="summary-label">Итог</div>
                  <div className="summary-value">{money(sum(selectedItems))}</div>
                </div>
              </div>
              <div className="tournament-actions">
                <IonButton href={api.exportUrl(true)} target="_blank">
                  Скачать итоговую таблицу
                </IonButton>
                <IonButton fill="outline" onClick={restart}>
                  Пройти заново
                </IonButton>
              </div>
              <div className="section-title">Сводка</div>
              <div className="item-grid">
                {selectedItems.map((item) => (
                  <IonCard key={item.id} className="item-card">
                    {item.images[0] ? (
                      <img className="item-cover" src={imageUrl(item.images[0])} alt={item.title} loading="lazy" />
                    ) : (
                      <div className="item-cover placeholder">
                        <IonIcon icon={imageOutline} />
                      </div>
                    )}
                    <IonCardContent>
                      <div className="item-title">{item.title}</div>
                      <div className="item-meta">
                        <IonBadge color="medium">{item.room.name}</IonBadge>
                        <IonBadge color="success">{item.category.name}</IonBadge>
                      </div>
                      <div className="item-price">{money(item.total_price ?? item.price)}</div>
                    </IonCardContent>
                  </IonCard>
                ))}
              </div>
            </>
          ) : (
            <>
              <IonProgressBar value={progress} />
              <div className="tournament-head">
                <div>
                  <div className="summary-label">
                    {roundIndex + 1} из {rounds.length}
                  </div>
                  <h1>
                    {currentRound.roomName} · {currentRound.categoryName}
                  </h1>
                </div>
                <IonChip color="medium">
                  <IonLabel>{currentRound.items.length} вариантов</IonLabel>
                </IonChip>
              </div>
              <div className="item-grid tournament-grid">
                {currentRound.items.map((item) => (
                  <IonCard
                    key={item.id}
                    button
                    className={`item-card tournament-card ${item.is_selected ? 'selected' : ''}`}
                    onClick={() => persistRound(item.id)}
                  >
                    {item.images[0] ? (
                      <img className="item-cover" src={imageUrl(item.images[0])} alt={item.title} loading="lazy" />
                    ) : (
                      <div className="item-cover placeholder">
                        <IonIcon icon={imageOutline} />
                      </div>
                    )}
                    <IonCardContent>
                      <div className="item-title">{item.title}</div>
                      <div className="item-price">{money(item.total_price ?? item.price)}</div>
                      {item.dimensions && <div className="tournament-dimensions">{item.dimensions}</div>}
                      {item.is_selected && (
                        <IonBadge color="success">
                          <IonIcon icon={checkmarkCircleOutline} /> Выбрано
                        </IonBadge>
                      )}
                    </IonCardContent>
                  </IonCard>
                ))}
              </div>
              <div className="tournament-actions">
                <IonButton disabled={saving} color="medium" fill="outline" onClick={() => persistRound(null)}>
                  Пропустить категорию
                </IonButton>
              </div>
            </>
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
