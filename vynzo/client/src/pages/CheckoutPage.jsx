import { useEffect, useState } from 'react';
import { Check, CreditCard, IndianRupee, MapPin, PackageCheck, Truck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../services/api';
import { createRandomId } from '../utils/randomId';
import { useStore } from '../context/useStore';

const formatPrice = (price) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

function CheckoutPage() {
  const { cartTotals } = useStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState('standard');
  const [coupon, setCoupon] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(null);
  const [deliveryCheck, setDeliveryCheck] = useState(null);

  useEffect(() => {
    api.get('/account/addresses').then(({ data }) => {
      setAddresses(data.addresses || []);
      setAddressId((data.addresses || []).find((address) => address.isDefault)?._id || data.addresses?.[0]?._id || '');
    }).catch(() => setAddresses([]));
  }, []);

  useEffect(() => {
    const address = addresses.find((item) => item._id === addressId);
    if (!address?.pincode) {
      setDeliveryCheck(null);
      return;
    }
    api.post('/location/check-serviceability', { pincode: address.pincode, subtotal: cartTotals.subtotal })
      .then(({ data }) => setDeliveryCheck(data))
      .catch((error) => setDeliveryCheck({ serviceable: false, reason: error.message }));
  }, [addressId, addresses, cartTotals.subtotal]);

  const discount = coupon.trim().toUpperCase() === 'VYNZO10' ? Math.round(cartTotals.subtotal * 0.1) : 0;
  const delivery = deliveryMethod === 'express' ? 149 : cartTotals.delivery;
  const total = Math.max(0, cartTotals.subtotal + delivery - discount);

  const placeOrder = async () => {
    if (!addressId) return toast.error('Choose a delivery address');
    setSubmitting(true);
    try {
      const idempotencyKey = `order_${createRandomId()}`;
      const { data } = await api.post('/orders/checkout', {
        addressId,
        deliveryMethod,
        couponCode: coupon,
        paymentMethod,
        idempotencyKey,
      }, { headers: { 'Idempotency-Key': idempotencyKey } });

      if (paymentMethod === 'COD') {
        setConfirmed(data.order);
        setStep(6);
      } else if (window.Razorpay && data.razorpay) {
        const checkout = new window.Razorpay({
          key: data.razorpay.keyId,
          amount: data.razorpay.amount,
          currency: data.razorpay.currency,
          order_id: data.razorpay.orderId,
          name: 'VYNZO',
          description: 'Secure VYNZO purchase',
          handler: async (payment) => {
            try {
              await api.post('/payments/verify', {
                ...payment,
                orderId: data.order._id,
              });
              setConfirmed(data.order);
              setStep(6);
            } catch (error) {
              toast.error(error.message || 'Payment verification failed');
            }
          },
          modal: { ondismiss: () => toast.info('Payment cancelled') },
          theme: { color: '#2563EB' },
        });
        checkout.open();
      } else {
        toast.error('Razorpay checkout is unavailable');
      }
    } catch (error) {
      toast.error(error.message || 'Could not place order');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = ['Cart', 'Address', 'Delivery', 'Coupon', 'Payment'];

  if (step === 6) {
    return (
      <div className="order-confirmation">
        <div><span><Check size={30} /></span><small>Order confirmed</small><h1>Your order is on the way</h1><p>Order number <strong>{confirmed?.orderNumber}</strong></p><button type="button" onClick={() => navigate('/dashboard/customer')}>Track order</button></div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <div className="container">
        <div className="checkout-heading"><div><small>Secure checkout</small><h1>Complete your order</h1></div><span><span>{step}</span> / 5</span></div>
        <div className="checkout-progress">{steps.map((label, index) => <button type="button" key={label} className={step >= index + 1 ? 'active' : ''} onClick={() => step > index + 1 && setStep(index + 1)}><span>{index + 1}</span>{label}</button>)}</div>
        <div className="checkout-layout">
          <main className="checkout-panel">
            {step === 1 && <section><h2>Cart review</h2><p>Review your bag before choosing delivery details.</p><div className="checkout-review"><PackageCheck size={22} /><div><strong>Products are ready</strong><small>Pricing and stock are validated securely.</small></div></div>            <button type="button" className="checkout-next" disabled={cartTotals.subtotal <= 0} onClick={() => setStep(2)}>Continue to address</button></section>}
            {step === 2 && <section><h2>Delivery address</h2>{addresses.length ? <div className="checkout-addresses">{addresses.map((address) => <button type="button" key={address._id} className={addressId === address._id ? 'active' : ''} onClick={() => setAddressId(address._id)}><MapPin size={18} /><span><strong>{address.name} {address.isDefault ? '(Default)' : ''}</strong><small>{address.line1}, {address.city}, {address.state} - {address.pincode}</small></span><Check size={16} /></button>)}</div> : <div className="checkout-empty"><p>No saved address found.</p><button type="button" onClick={() => navigate('/dashboard/customer')}>Add an address</button></div>}
              {deliveryCheck && <div className={deliveryCheck.serviceable ? 'checkout-review' : 'checkout-empty'}>{deliveryCheck.serviceable ? <><Truck size={20} /><div><strong>Delivery available</strong><small>{deliveryCheck.postalVerified === false ? 'Postal details temporarily unavailable · ' : ''}{deliveryCheck.location?.district || 'India'}, {deliveryCheck.location?.postOffices?.[0]?.state || ''} · COD {deliveryCheck.codAvailable ? 'available' : 'not available'} · Standard delivery {deliveryCheck.standardDays} days</small></div></> : <p>{deliveryCheck.reason || 'This PIN code is not currently serviceable'}</p>}</div>}
              <button type="button" className="checkout-next" disabled={!addressId || deliveryCheck?.serviceable === false} onClick={() => setStep(3)}>Continue to delivery</button></section>}
            {step === 3 && <section><h2>Delivery method</h2><div className="delivery-options"><button type="button" className={deliveryMethod === 'standard' ? 'active' : ''} onClick={() => setDeliveryMethod('standard')}><Truck size={20} /><span><strong>Standard delivery</strong><small>3–5 business days</small></span><strong>{cartTotals.delivery === 0 ? 'FREE' : formatPrice(cartTotals.delivery)}</strong></button><button type="button" className={deliveryMethod === 'express' ? 'active' : ''} onClick={() => setDeliveryMethod('express')}><Truck size={20} /><span><strong>Express delivery</strong><small>1–2 business days</small></span><strong>₹149</strong></button></div><button type="button" className="checkout-next" onClick={() => setStep(4)}>Continue to coupon</button></section>}
            {step === 4 && <section><h2>Apply coupon</h2><div className="coupon-input"><IndianRupee size={18} /><input value={coupon} onChange={(event) => setCoupon(event.target.value.toUpperCase())} placeholder="Enter coupon code" /><button type="button" onClick={() => coupon ? toast.success(coupon === 'VYNZO10' ? 'VYNZO10 applied' : 'Coupon is not valid') : toast.error('Enter a coupon')}>Apply</button></div><small className="coupon-hint">Development offer: use VYNZO10 for 10% off.</small><button type="button" className="checkout-next" onClick={() => setStep(5)}>Continue to payment</button></section>}
            {step === 5 && <section><h2>Payment method</h2><div className="payment-options"><button type="button" className={paymentMethod === 'COD' ? 'active' : ''} onClick={() => setPaymentMethod('COD')}><IndianRupee size={20} /><span><strong>Cash on Delivery</strong><small>Pay when your order arrives</small></span></button><button type="button" className={paymentMethod === 'UPI' ? 'active' : ''} onClick={() => setPaymentMethod('UPI')}><CreditCard size={20} /><span><strong>UPI</strong><small>Pay securely using any UPI app</small></span></button><button type="button" className={paymentMethod === 'CARD' ? 'active' : ''} onClick={() => setPaymentMethod('CARD')}><CreditCard size={20} /><span><strong>Debit or credit card</strong><small>Visa, Mastercard, RuPay and more</small></span></button></div><button type="button" className="checkout-next" disabled={submitting} onClick={placeOrder}>{submitting ? 'Processing...' : 'Place order securely'}</button></section>}
          </main>
          <aside className="checkout-summary"><h2>Order summary</h2><div><span>Subtotal</span><strong>{formatPrice(cartTotals.subtotal)}</strong></div><div><span>Delivery</span><strong>{delivery === 0 ? 'FREE' : formatPrice(delivery)}</strong></div>{discount > 0 && <div><span>Coupon</span><strong>-{formatPrice(discount)}</strong></div>}<div className="checkout-summary-total"><span>Total</span><strong>{formatPrice(total)}</strong></div></aside>
        </div>
      </div>
    </div>
  );
}

export default CheckoutPage;
