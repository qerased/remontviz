import { IonBadge, IonButton, IonCard, IonCardContent, IonIcon, IonItem, IonLabel } from '@ionic/react';
import { imageOutline, openOutline } from 'ionicons/icons';
import { useHistory } from 'react-router';

import { imageUrl, Item } from './api';
import { money } from './format';

export function ItemCard({ item }: { item: Item }) {
  const history = useHistory();
  const cover = item.images[0];

  return (
    <IonCard button className="item-card" onClick={() => history.push(`/items/${item.id}`)}>
      {cover ? (
        <img className="item-cover" src={imageUrl(cover)} alt={item.title} loading="lazy" />
      ) : (
        <div className="item-cover placeholder">
          <IonIcon icon={imageOutline} />
        </div>
      )}
      <IonCardContent>
        <div className="item-title">{item.title}</div>
        <div className="item-meta">
          <IonBadge color="medium">{item.room.name}</IonBadge>
          <IonBadge color={item.is_selected ? 'success' : 'light'}>{item.is_selected ? 'Берем' : item.category.name}</IonBadge>
        </div>
        <div className="item-price">{money(item.total_price ?? item.price)}</div>
      </IonCardContent>
    </IonCard>
  );
}

export function EmptyState({ text }: { text: string }) {
  return <div className="empty-state">{text}</div>;
}

export function LinkItem({ item }: { item: Item }) {
  if (!item.url) return null;
  return (
    <IonItem button detail={false} href={item.url} target="_blank" rel="noreferrer">
      <IonIcon icon={openOutline} slot="start" />
      <IonLabel>{item.link_label || 'Открыть ссылку'}</IonLabel>
    </IonItem>
  );
}

export function ImportButton({ onDone }: { onDone: () => void }) {
  return (
    <IonButton fill="outline" size="small" onClick={onDone}>
      Импорт XLSX
    </IonButton>
  );
}
