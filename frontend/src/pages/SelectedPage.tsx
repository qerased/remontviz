import { IonContent, IonHeader, IonPage, IonRefresher, IonRefresherContent, IonTitle, IonToolbar } from '@ionic/react';
import { useEffect, useState } from 'react';

import { api, Item } from '../api';
import { EmptyState, ItemCard } from '../components';
import { money, sum } from '../format';

export function SelectedPage() {
  const [items, setItems] = useState<Item[]>([]);

  async function load() {
    setItems(await api.items({ is_selected: true }));
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Берем</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonRefresher slot="fixed" onIonRefresh={(event) => load().finally(() => event.detail.complete())}>
          <IonRefresherContent />
        </IonRefresher>
        <main className="page-shell">
          <div className="summary-grid">
            <div className="summary-tile">
              <div className="summary-label">Выбрано</div>
              <div className="summary-value">{items.length}</div>
            </div>
            <div className="summary-tile">
              <div className="summary-label">Сумма</div>
              <div className="summary-value">{money(sum(items))}</div>
            </div>
          </div>

          {items.length === 0 ? (
            <EmptyState text="Пока нет выбранных позиций." />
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
