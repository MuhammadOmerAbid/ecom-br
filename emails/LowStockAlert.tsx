import { Body, Container, Head, Heading, Html, Preview, Row, Column, Text, Hr } from '@react-email/components';

interface LowStockAlertEmailProps {
  variants: Array<{ sku: string; product: { name: string }; inventory?: { quantity: number; reorderPoint: number } | null }>;
}

export function LowStockAlertEmail({ variants }: LowStockAlertEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>{`Low stock alert — ${variants.length} item(s) need restocking`}</Preview>
      <Body style={{ fontFamily: 'Montserrat, sans-serif', background: '#f5f0ea', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: 600, margin: '0 auto', padding: '40px 20px' }}>
          <Heading style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 36, color: '#141410', margin: '0 0 40px' }}>
            LuminaDecor
          </Heading>
          <Heading as="h2" style={{ fontSize: 20, fontWeight: 600, color: '#141410', margin: '0 0 8px' }}>
            Low Stock Alert
          </Heading>
          <Text style={{ fontSize: 13, color: '#424843', margin: '0 0 32px' }}>
            The following items have fallen at or below their reorder point.
          </Text>
          <Container style={{ background: '#fff', border: '1px solid #e5e2dc', borderRadius: 4, padding: '24px 28px' }}>
            <Row style={{ marginBottom: 12 }}>
              <Column style={{ fontSize: 11, letterSpacing: '0.25em', textTransform: 'uppercase', color: '#8b928c', width: '50%' }}>Product</Column>
              <Column style={{ fontSize: 11, letterSpacing: '0.25em', textTransform: 'uppercase', color: '#8b928c', width: '25%' }}>SKU</Column>
              <Column style={{ fontSize: 11, letterSpacing: '0.25em', textTransform: 'uppercase', color: '#8b928c', width: '25%', textAlign: 'right' }}>Stock</Column>
            </Row>
            <Hr style={{ border: 'none', borderTop: '1px solid #e5e2dc', margin: '0 0 12px' }} />
            {variants.map((v) => (
              <Row key={v.sku} style={{ marginBottom: 10 }}>
                <Column style={{ fontSize: 13, color: '#141410', width: '50%' }}>{v.product.name}</Column>
                <Column style={{ fontSize: 12, color: '#424843', width: '25%' }}>{v.sku}</Column>
                <Column style={{ fontSize: 13, fontWeight: 700, color: v.inventory?.quantity === 0 ? '#c0392b' : '#e67e22', width: '25%', textAlign: 'right' }}>
                  {v.inventory?.quantity ?? 0}
                </Column>
              </Row>
            ))}
          </Container>
          <Text style={{ fontSize: 11, color: '#8b928c', textAlign: 'center', marginTop: 40 }}>
            © 2026 LuminaDecor · All rights reserved
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
