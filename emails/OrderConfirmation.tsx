import {
  Body, Container, Head, Heading, Hr, Html, Img,
  Preview, Section, Text, Row, Column,
} from '@react-email/components';

interface OrderConfirmationEmailProps {
  order: {
    id: string;
    total: number;
    items: Array<{ quantity: number; unitPrice: number; variant: { sku: string; product: { name: string; images: { url: string }[] } } }>;
    shippingAddress: { line1: string; city: string; state: string; postalCode: string };
  };
}

export function OrderConfirmationEmail({ order }: OrderConfirmationEmailProps) {
  const orderId = order.id.slice(-8).toUpperCase();

  return (
    <Html>
      <Head />
      <Preview>Your LuminaDecor order #{orderId} has been confirmed.</Preview>
      <Body style={{ fontFamily: 'Montserrat, sans-serif', background: '#f5f0ea', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: 600, margin: '0 auto', padding: '40px 20px' }}>
          <Heading style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 36, color: '#141410', margin: '0 0 8px' }}>
            LuminaDecor
          </Heading>
          <Text style={{ fontSize: 11, letterSpacing: '0.3em', textTransform: 'uppercase', color: '#8b928c', margin: '0 0 40px' }}>
            Architecture of Atmosphere
          </Text>

          <Heading as="h2" style={{ fontSize: 20, fontWeight: 600, color: '#141410', margin: '0 0 8px' }}>
            Order Confirmed
          </Heading>
          <Text style={{ fontSize: 13, color: '#424843', margin: '0 0 32px' }}>
            Thank you for your order. We'll begin preparing it right away.
          </Text>

          <Section style={{ background: '#fff', border: '1px solid #e5e2dc', borderRadius: 4, padding: '24px 28px', marginBottom: 24 }}>
            <Text style={{ fontSize: 11, letterSpacing: '0.3em', textTransform: 'uppercase', color: '#8b928c', margin: '0 0 16px' }}>
              Order #{orderId}
            </Text>
            {order.items.map((item, i) => (
              <Row key={i} style={{ marginBottom: 12 }}>
                <Column style={{ fontSize: 13, color: '#141410' }}>
                  {item.variant.product.name} × {item.quantity}
                </Column>
                <Column style={{ fontSize: 13, color: '#141410', textAlign: 'right' }}>
                  PKR {(Number(item.unitPrice) * item.quantity).toLocaleString()}
                </Column>
              </Row>
            ))}
            <Hr style={{ border: 'none', borderTop: '1px solid #e5e2dc', margin: '16px 0' }} />
            <Row>
              <Column style={{ fontSize: 14, fontWeight: 700, color: '#141410' }}>Total</Column>
              <Column style={{ fontSize: 14, fontWeight: 700, color: '#141410', textAlign: 'right' }}>
                PKR {Number(order.total).toLocaleString()}
              </Column>
            </Row>
          </Section>

          <Section style={{ background: '#fff', border: '1px solid #e5e2dc', borderRadius: 4, padding: '24px 28px' }}>
            <Text style={{ fontSize: 11, letterSpacing: '0.3em', textTransform: 'uppercase', color: '#8b928c', margin: '0 0 12px' }}>
              Shipping To
            </Text>
            <Text style={{ fontSize: 13, color: '#141410', margin: 0 }}>
              {order.shippingAddress.line1}, {order.shippingAddress.city},{' '}
              {order.shippingAddress.state} {order.shippingAddress.postalCode}
            </Text>
          </Section>

          <Text style={{ fontSize: 11, color: '#8b928c', textAlign: 'center', marginTop: 40 }}>
            © 2026 LuminaDecor · All rights reserved
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
