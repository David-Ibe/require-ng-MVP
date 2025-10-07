import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription } from "@/components/ui/alert-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { useRealTimeRates } from "@/contexts/RealTimeRatesContext";

const SendBitcoin: React.FC = () => {
  const navigate = useNavigate();
  const { getCryptoPrice } = useRealTimeRates();
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [feeHint, setFeeHint] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const btcPrice = getCryptoPrice("BTC") || 0;
  const usdApprox = useMemo(() => {
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0 || !btcPrice) return "";
    const usd = num * btcPrice;
    return `≈ $${usd.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }, [amount, btcPrice]);

  const validate = () => {
    if (!recipient || recipient.length < 14 || !recipient.startsWith("bc1")) {
      toast.error("Invalid BTC address", { description: "Please enter a valid bech32 address." });
      return false;
    }
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      toast.error("Invalid amount", { description: "Enter a positive BTC amount." });
      return false;
    }
    return true;
  };

  const onEstimate = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/transactions/fees/bitcoin");
      const data = await res.json();
      setFeeHint(`${data.data?.satsPerVb} sats/vB (est.)`);
    } catch (_) {
      setFeeHint(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Debounce fee estimation as user types valid inputs
    const t = setTimeout(() => {
      if (recipient?.startsWith("bc1") && Number(amount) > 0) {
        onEstimate();
      }
    }, 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipient, amount]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setConfirmOpen(true);
  };

  const onConfirmSend = async () => {
    try {
      setLoading(true);
      const resp = await fetch("/api/transactions/send-bitcoin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientAddress: recipient, amount: Number(amount) })
      });
      const json = await resp.json();
      if (!resp.ok || !json.success) {
        throw new Error(json.message || "Send failed");
      }
      toast.success("Bitcoin sent", { description: `TxID: ${json.data.txid}` });
      navigate("/transactions");
    } catch (err: any) {
      toast.error("Send failed", { description: err.message || "Unable to send BTC" });
    } finally {
      setLoading(false);
      setConfirmOpen(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl p-6">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Send Bitcoin</h1>
          <p className="text-sm text-gray-500">Bech32 addresses only (bc1…). Network: Bitcoin Mainnet</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Form Card */}
        <Card className="border-gray-200">
          <CardContent className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-medium rounded-full px-2.5 py-1 bg-gray-100 text-gray-700 border border-gray-200">Bitcoin · Mainnet</div>
              {feeHint && <div className="text-xs text-gray-600">Fee: {feeHint}</div>}
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <Label htmlFor="recipient">Recipient BTC Address</Label>
                <Input id="recipient" placeholder="bc1q…" value={recipient} onChange={(e) => setRecipient(e.target.value)} className="mt-1" />
                <p className="mt-1 text-xs text-gray-500">Use the exact address from the recipient’s Bitcoin wallet.</p>
              </div>
              <div>
                <Label htmlFor="amount">Amount (BTC)</Label>
                <Input id="amount" type="number" step="0.00000001" min="0" placeholder="0.001" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1" />
                {usdApprox && <p className="mt-1 text-xs text-gray-500">{usdApprox}</p>}
              </div>
              <div className="flex items-center gap-3">
                <Button type="button" variant="secondary" onClick={onEstimate} disabled={loading}>Estimate Fee</Button>
                {feeHint && <span className="text-sm text-gray-500">Estimated: {feeHint}</span>}
              </div>
              <div className="flex gap-3">
                <Button type="submit" disabled={loading || !recipient || !amount}>{loading ? "Sending..." : "Send BTC"}</Button>
                <Button type="button" variant="outline" onClick={() => navigate(-1)} disabled={loading}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Summary / Tips Card */}
        <Card className="border-gray-200">
          <CardContent className="p-6 space-y-4">
            <h3 className="text-sm font-semibold text-gray-900">Before you send</h3>
            <ul className="list-disc pl-5 space-y-2 text-sm text-gray-600">
              <li>Double‑check the address. Bitcoin transactions are irreversible.</li>
              <li>Fees depend on network congestion. Estimates are based on current mempool data.</li>
              <li>For large transfers, consider a small test transaction first.</li>
            </ul>
            <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
              <div className="flex items-center justify-between">
                <span>Amount</span>
                <span className="font-medium">{amount || "0"} BTC</span>
              </div>
              {usdApprox && (
                <div className="flex items-center justify-between">
                  <span>Approx. value</span>
                  <span className="text-gray-800">{usdApprox}</span>
                </div>
              )}
              {feeHint && (
                <div className="flex items-center justify-between">
                  <span>Fee estimate</span>
                  <span className="text-gray-800">{feeHint}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Bitcoin Send</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to send {amount || "0"} BTC to:
              <br />
              <span className="font-mono break-all">{recipient}</span>
              {feeHint && (
                <div className="mt-2 text-sm text-muted-foreground">Estimated fee: {feeHint}</div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onConfirmSend} disabled={loading}>
              {loading ? "Sending..." : "Confirm Send"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SendBitcoin;
