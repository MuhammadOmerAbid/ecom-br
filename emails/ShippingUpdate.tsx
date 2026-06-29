import { Body, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components';

interface ShippingUpdateEmailProps {
  order: { id: string; trackingNumber?: string | null; carrier?: string | null; shippingAddress: { city: string } };
}

export function ShippingUpdateEmail({ order }: ShippingUpdateEmailProps) {
  const orderId = order.id.slice(-8).toUpperCase();

  return (
    <Html>
      <Head />
      <Preview>Your LuminaDecor order #{orderId} is on its way!</Preview>
      <Body style={{ fontFamily: 'Montserrat, sans-serif', background: '#f5f0ea', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: 600, margin: '0 auto', padding: '40px 20px' }}>
          <Heading style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 36, color: '#141410', margin: '0 0 40px' }}>
            LuminaDecor
          </Heading>
          <Heading as="h2" style={{ fontSize: 20, fontWeight: 600, color: '#141410', margin: '0 0 8px' }}>
            Your order is on its way
          </Heading>
          <Text style={{ fontSize: 13, color: '#424843', margin: '0 0 32px' }}>
            Order #{orderId} has been shipped and is heading to {order.shippingAddress.city}.
          </Text>
          {order.trackingNumber && (
            <Section style={{ background: '#fff', border: '1px solid #e5e2dc', borderRadius: 4, padding: '24px 28px' }}>
              <Text style={{ fontSize: 11, letterSpacing: '0.3em', textTransform: 'uppercase', color: '#8b928c', margin: '0 0 8px' }}>
                Tracking
              </Text>
              <Text style={{ fontSize: 14, fontWeight: 600, color: '#141410', margin: 0 }}>
                {order.carrier} — {order.trackingNumber}
              </Text>
            </Section>
          )}
          <Text style={{ fontSize: 11, color: '#8b928c', textAlign: 'center', marginTop: 40 }}>
            © 2026 LuminaDecor · All rights reserved
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
