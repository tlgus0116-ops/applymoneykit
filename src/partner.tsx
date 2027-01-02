import { Button } from '@toss/tds-mobile';
import { usePartner } from './remote';
import { openLink } from './storage';

export default function PartnerCard() {
  const [partner] = usePartner();

  if (!partner.on || !/^intoss:\/\/[a-z0-9-]+/.test(partner.url)) return null;

  return (
    <article className="card partner">
      <h2>{partner.title}</h2>
      <p className="summary">{partner.text}</p>
      <Button display="block" variant="weak" size="medium" onClick={() => void openLink(partner.url)}>
        {partner.button}
      </Button>
    </article>
  );
}
