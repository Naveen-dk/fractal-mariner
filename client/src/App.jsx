import { useState } from 'react'

function App() {
  const [amount, setAmount] = useState('')
  const [message, setMessage] = useState('')

  const handlePayment = async () => {
    if (!amount || amount <= 0) {
      alert("Please enter a valid amount");
      return;
    }

    // In a real MNC project, you would first call your backend 
    // to create an 'Order ID' before opening this popup.
    const options = {
      key: "rzp_test_your_id_here", // Replace with your Test Key from Razorpay Dashboard
      amount: amount * 100, // Amount is in paise (100 paise = 1 INR)
      currency: "INR",
      name: "D.K. Naveen Payments",
      description: "Test Transaction",
      handler: function (response) {
        // This runs if the payment is successful
        setMessage(`Success! Payment ID: ${response.razorpay_payment_id}`);
        alert("Payment Successful!");
      },
      prefill: {
        name: "D.K. Naveen",
        email: "test@example.com",
        contact: "9999999999"
      },
      notes: { address: "Trichy, Tamil Nadu" },
      theme: { color: "#646cff" }
    };

    const rzp = new window.Razorpay(options);
    rzp.open(); // This opens the actual payment UI
  }

  return (
    <div style={{
      padding: '40px',
      textAlign: 'center',
      fontFamily: 'Arial',
      backgroundColor: '#242424',
      color: 'white',
      minHeight: '100vh'
    }}>
      <h1>UPI Payment Dashboard</h1>
      <div style={{ margin: '20px auto', padding: '20px', border: '1px solid #444', borderRadius: '10px', maxWidth: '400px' }}>
        <p>Enter amount to experience the UPI popup</p>
        <input
          type="number"
          placeholder="Amount (INR)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          style={{ padding: '12px', width: '80%', borderRadius: '5px', border: 'none', marginBottom: '20px' }}
        />
        <br />
        <button
          onClick={handlePayment}
          style={{
            padding: '12px 30px',
            backgroundColor: '#646cff',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: 'bold'
          }}
        >
          Pay Now (UPI/Card)
        </button>
      </div>
      {message && <p style={{ marginTop: '20px', color: '#4bb543' }}>{message}</p>}
    </div>
  )
}

export default App