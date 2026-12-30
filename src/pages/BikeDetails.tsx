// src/pages/BikeDetails.tsx
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useParams, useNavigate } from "react-router-dom";
import {
  Loader2,
  ArrowLeft,
  Edit,
  CheckCircle,
  IndianRupee,
  MapPin,
  User,
  Phone,
  ImagePlus,
  Images,
  Plus,
  X,
  Wrench,
  Trash2,
  Download,
  Crop,
  RotateCcw,
  Gauge,
  UserCheck,
  Banknote,
  Landmark,
} from "lucide-react";
import { getBikeById, updateBike } from "../services/bikeService";
import { uploadImageToCloudinary } from "../lib/uploadImage";
import { doc, deleteDoc, updateDoc, deleteField } from "firebase/firestore";
import { db } from "../firebase/config";
import ConfirmAlert from "../components/ConfirmAlert";
import SuccessAlert from "../components/SuccessAlert";
import DocumentEditorModal from "../components/DocumentEditorModal";
import type { Bike, Expense, BikeDocument, PaymentMode } from "../types";
import { cn, formatOwnership } from "../lib/utils";
import { BikeDetailsSkeleton } from "../components/Skeletons";
import HoldAmountSection from "../components/HoldAmountSection";
import RegPlateBadge from "../components/RegPlateBadge";
import BikeLoader from "../components/BikeLoader";

type ViewedDocument = {
  id: string;
  url: string;
  title: string;
  isBuyerDoc?: boolean;
};

type BuyerDocUpload = {
  id: string;
  file: File;
  preview: string;
  name: string;
  isEdited?: boolean;
};

export default function BikeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [bike, setBike] = useState<Bike | null>(null);
  const [loading, setLoading] = useState(true);

  const [showGallery, setShowGallery] = useState(false);
  const [showSoldModal, setShowSoldModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);

  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [showUnsoldAlert, setShowUnsoldAlert] = useState(false);
  const [isProcessingAction, setIsProcessingAction] = useState(false);

  const [viewDoc, setViewDoc] = useState<ViewedDocument | null>(null);
  const [showDocEditor, setShowDocEditor] = useState(false);
  const [isSavingEditedDoc, setIsSavingEditedDoc] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [expDesc, setExpDesc] = useState("");
  const [expAmt, setExpAmt] = useState("");
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  const [soldPrice, setSoldPrice] = useState("");
  const [soldDate, setSoldDate] = useState(new Date().toISOString().split("T")[0]);
  const [saleMode, setSaleMode] = useState<PaymentMode>("cash");
  const [financeProvider, setFinanceProvider] = useState("");
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerAddress, setBuyerAddress] = useState("");
  const [buyerDocs, setBuyerDocs] = useState<BuyerDocUpload[]>([]);
  const [editingBuyerDocId, setEditingBuyerDocId] = useState<string | null>(null);

  const [successAction, setSuccessAction] = useState<{
    title: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    const container = document.getElementById("app-scroll-container");
    if (container) container.scrollTop = 0;

    if (id) {
      getBikeById(id).then((data) => {
        setBike(data);
        setLoading(false);
      });
    }
  }, [id]);

  const totalExpenses =
    bike?.expenses?.reduce((sum, exp) => sum + exp.amount, 0) || 0;
  const actualTotalCost =
    (bike?.purchasePrice || 0) + (bike?.pendingChallan || 0) + totalExpenses;
  const expectedProfit =
    bike && soldPrice ? Number(soldPrice) - actualTotalCost : 0;

  const bikeDocuments: BikeDocument[] = Array.isArray(bike?.documents)
    ? bike.documents
    : [
        bike?.rcFrontUrl
          ? { id: "rc-front", name: "RC Front", url: bike.rcFrontUrl }
          : null,
        bike?.rcBackUrl
          ? { id: "rc-back", name: "RC Back", url: bike.rcBackUrl }
          : null,
        bike?.insuranceUrl
          ? { id: "insurance", name: "Insurance", url: bike.insuranceUrl }
          : null,
        bike?.sellerIdProofUrl
          ? { id: "seller-id", name: "Seller ID", url: bike.sellerIdProofUrl }
          : null,
      ].filter((d): d is BikeDocument => Boolean(d));

  const buyerDocuments: BikeDocument[] = (() => {
    if (!bike?.customer) return [];
    if (Array.isArray(bike.customer.documents)) return bike.customer.documents;
    if (bike.customer.idProofUrl) {
      return [
        {
          id: "legacy-buyer-id",
          name: "Buyer ID",
          url: bike.customer.idProofUrl,
        },
      ];
    }
    return [];
  })();

  const handleDownloadImage = async (url: string, label: string) => {
    if (!url || isDownloading) return;
    setIsDownloading(true);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Fetch failed");
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const ext = blob.type.split("/")[1] || "jpg";
      const safeName = `${bike?.regNo || "JP_Bike"}_${label}`.replace(
        /[^a-zA-Z0-9_-]/g,
        "_"
      );

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `${safeName}.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      const fallbackUrl = url.includes("/upload/")
        ? url.replace("/upload/", "/upload/fl_attachment/")
        : url;
      window.open(fallbackUrl, "_blank");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleLiveDocumentEditSave = async (
    editedFile: File,
    editedPreview: string
  ) => {
    if (!id || !bike || !viewDoc) return;
    setShowDocEditor(false);
    setIsSavingEditedDoc(true);

    try {
      const uploadedUrl = await uploadImageToCloudinary(editedFile);
      URL.revokeObjectURL(editedPreview);

      if (viewDoc.isBuyerDoc && bike.customer) {
        const updatedBuyerDocs = buyerDocuments.map((d) =>
          d.id === viewDoc.id ? { ...d, url: uploadedUrl } : d
        );
        const updatedCustomer = {
          ...bike.customer,
          documents: updatedBuyerDocs,
          idProofUrl: "",
        };
        await updateBike(id, { customer: updatedCustomer });
        setBike({ ...bike, customer: updatedCustomer });
      } else {
        const updatedDocuments = bikeDocuments.map((d) =>
          d.id === viewDoc.id ? { ...d, url: uploadedUrl } : d
        );
        await updateBike(id, {
          documents: updatedDocuments,
          rcFrontUrl: "",
          rcBackUrl: "",
          insuranceUrl: "",
          sellerIdProofUrl: "",
        });
        setBike({
          ...bike,
          documents: updatedDocuments,
          rcFrontUrl: "",
          rcBackUrl: "",
          insuranceUrl: "",
          sellerIdProofUrl: "",
        });
      }

      setViewDoc({ ...viewDoc, url: uploadedUrl });
    } catch (error) {
      console.error("Failed to save edited document:", error);
      alert("Failed to update document. Please try again.");
    } finally {
      setIsSavingEditedDoc(false);
    }
  };

  const handleDelete = async () => {
    setIsProcessingAction(true);
    try {
      await deleteDoc(doc(db, "bikes", id!));
      setShowDeleteAlert(false);
      setSuccessAction({
        title: "Deleted!",
        message: "Bike has been permanently removed.",
      });
      setTimeout(() => navigate("/inventory", { replace: true }), 1500);
    } catch {
      alert("Error deleting bike");
    }
    setIsProcessingAction(false);
  };

  const handleRevertToUnsold = async () => {
    if (!id || !bike) return;
    setIsProcessingAction(true);
    try {
      await updateDoc(doc(db, "bikes", id), {
        status: "in-stock",
        soldPrice: deleteField(),
        soldDate: deleteField(),
        saleMode: deleteField(),
        financeProvider: deleteField(),
        customer: deleteField(),
      });

      const revertedBike: Bike = { ...bike, status: "in-stock" };
      delete revertedBike.soldPrice;
      delete revertedBike.soldDate;
      delete revertedBike.saleMode;
      delete revertedBike.financeProvider;
      delete revertedBike.customer;

      setBike(revertedBike);
      setShowUnsoldAlert(false);
      setSuccessAction({
        title: "Marked Unsold!",
        message: "Bike moved back to active In-Stock inventory.",
      });
      setTimeout(() => setSuccessAction(null), 1800);
    } catch (error) {
      console.error("Failed to mark unsold:", error);
      alert("Failed to revert sale. Please try again.");
    } finally {
      setIsProcessingAction(false);
    }
  };

  const openAddExpenseModal = () => {
    setEditingExpenseId(null);
    setExpDesc("");
    setExpAmt("");
    setShowExpenseModal(true);
  };

  const openEditExpenseModal = (exp: Expense) => {
    setEditingExpenseId(exp.id);
    setExpDesc(exp.description);
    setExpAmt(String(exp.amount));
    setShowExpenseModal(true);
  };

  const closeExpenseModal = () => {
    setShowExpenseModal(false);
    setEditingExpenseId(null);
    setExpDesc("");
    setExpAmt("");
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !bike) return;
    setIsSubmitting(true);
    try {
      let updatedExpenses: Expense[];

      if (editingExpenseId) {
        updatedExpenses = (bike.expenses || []).map((exp) =>
          exp.id === editingExpenseId
            ? { ...exp, description: expDesc, amount: Number(expAmt) }
            : exp
        );
      } else {
        const newExpense: Expense = {
          id: Date.now().toString(),
          description: expDesc,
          amount: Number(expAmt),
          date: new Date().toISOString().split("T")[0],
        };
        updatedExpenses = [...(bike.expenses || []), newExpense];
      }

      await updateBike(id, { expenses: updatedExpenses });
      setBike({ ...bike, expenses: updatedExpenses });
      closeExpenseModal();
    } catch {
      alert("Failed to save expense.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteExpense = async () => {
    if (!id || !bike || !expenseToDelete) return;
    setIsProcessingAction(true);
    try {
      const updatedExpenses = (bike.expenses || []).filter(
        (exp) => exp.id !== expenseToDelete.id
      );
      await updateBike(id, { expenses: updatedExpenses });
      setBike({ ...bike, expenses: updatedExpenses });
      setExpenseToDelete(null);
    } catch {
      alert("Failed to delete expense.");
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleBuyerDocsSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      const added: BuyerDocUpload[] = files.map((file, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        preview: URL.createObjectURL(file),
        name: "",
      }));
      setBuyerDocs((prev) => [...prev, ...added]);
      e.target.value = "";
    }
  };

  const handleBuyerDocNameChange = (docId: string, name: string) => {
    setBuyerDocs((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, name } : d))
    );
  };

  const removeBuyerDoc = (docId: string) => {
    setBuyerDocs((prev) => prev.filter((d) => d.id !== docId));
    if (editingBuyerDocId === docId) setEditingBuyerDocId(null);
  };

  const activeEditingBuyerDoc =
    buyerDocs.find((d) => d.id === editingBuyerDocId) || null;

  const handleSaveEditedBuyerDoc = (
    editedFile: File,
    editedPreview: string
  ) => {
    if (!editingBuyerDocId) return;
    setBuyerDocs((prev) =>
      prev.map((d) =>
        d.id === editingBuyerDocId
          ? { ...d, file: editedFile, preview: editedPreview, isEdited: true }
          : d
      )
    );
    setEditingBuyerDocId(null);
  };

  const handleMarkAsSold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !bike) return;
    setIsSubmitting(true);
    try {
      const uploadedBuyerDocs: BikeDocument[] = await Promise.all(
        buyerDocs.map(async (item, idx): Promise<BikeDocument> => {
          const url = await uploadImageToCloudinary(item.file);
          return {
            id: item.id,
            name: item.name.trim() || `Buyer Doc ${idx + 1}`,
            url,
          };
        })
      );

      const updateData: Partial<Bike> = {
        status: "sold",
        soldPrice: Number(soldPrice),
        soldDate: soldDate,
        saleMode,
        financeProvider: saleMode === "finance" ? financeProvider.trim() : "",
        customer: {
          name: buyerName,
          phone: buyerPhone,
          address: buyerAddress,
          documents: uploadedBuyerDocs,
          idProofUrl: uploadedBuyerDocs[0]?.url || "",
        },
      };
      await updateBike(id, updateData);
      setBike({ ...bike, ...updateData });
      setShowSoldModal(false);

      setSoldPrice("");
      setSaleMode("cash");
      setFinanceProvider("");
      setBuyerName("");
      setBuyerPhone("");
      setBuyerAddress("");
      setBuyerDocs([]);
    } catch {
      alert("Failed to mark as sold.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <BikeDetailsSkeleton />;
  if (!bike)
    return (
      <div className="min-h-full flex items-center justify-center font-display font-bold text-slate-400">
        Bike not found
      </div>
    );

  return (
    <div className="relative w-full h-full bg-showroom flex flex-col overflow-hidden">
      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar pb-8 relative">
        {/* Immersive Cover Image Hero */}
        <div className="relative w-full h-[38vh] min-h-[260px] bg-[#0e1017] shrink-0 overflow-hidden">
          {/* Floating Glass Nav Buttons */}
          <div className="absolute top-4 left-4 right-4 z-20 flex justify-between items-center">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 bg-black/45 backdrop-blur-xl rounded-2xl flex items-center justify-center text-white cursor-pointer border border-white/15 hover:bg-black/65 transition-all active:scale-90"
            >
              <ArrowLeft size={19} />
            </button>

            <div className="flex gap-2">
              <button
                onClick={() => setShowDeleteAlert(true)}
                className="w-10 h-10 bg-rose-500/25 backdrop-blur-xl rounded-2xl flex items-center justify-center text-rose-200 cursor-pointer border border-rose-400/35 hover:bg-rose-500/45 transition-all active:scale-90"
                title="Delete Bike"
              >
                <Trash2 size={16} />
              </button>

              <button
                onClick={() => navigate(`/edit-bike/${id}`)}
                className="w-10 h-10 bg-orange-500/30 backdrop-blur-xl rounded-2xl flex items-center justify-center text-orange-100 cursor-pointer border border-orange-400/40 hover:bg-orange-500/50 transition-all active:scale-90"
                title="Edit Bike"
              >
                <Edit size={16} />
              </button>
            </div>
          </div>

          {bike.images?.[0] ? (
            <img
              src={bike.images[0]}
              alt="Bike"
              onClick={() => setShowGallery(true)}
              className="w-full h-full object-cover cursor-pointer"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-600 font-display font-bold">
              No Photos Added
            </div>
          )}

          {/* Cinematic Gradient Fade */}
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#090a0e] via-[#090a0e]/60 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/55 to-transparent pointer-events-none" />

          <div className="absolute bottom-9 left-4 right-4 z-20 flex justify-between items-end">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] backdrop-blur-md border shadow-lg",
                bike.status === "in-stock"
                  ? "bg-orange-500/20 border-orange-400/40 text-orange-300"
                  : bike.status === "returned"
                  ? "bg-amber-500/20 border-amber-400/40 text-amber-300"
                  : "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
              )}
            >
              {bike.status === "in-stock" && (
                <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
              )}
              {bike.status.replace("-", " ")}
            </span>

            {bike.images && bike.images.length > 0 && (
              <button
                onClick={() => setShowGallery(true)}
                className="px-3 py-1.5 bg-black/60 hover:bg-black/80 backdrop-blur-md text-white rounded-full flex items-center gap-1.5 text-[11px] font-bold border border-white/15 cursor-pointer transition-all active:scale-95"
              >
                <Images size={13} className="text-orange-400" /> {bike.images.length}{" "}
                {bike.images.length === 1 ? "Photo" : "Photos"}
              </button>
            )}
          </div>
        </div>

        {/* Overlapping Main Detail Sheet */}
        <div className="relative z-10 px-3.5 -mt-6 shrink-0">
          <div className="moto-card rounded-[2rem] p-5 space-y-5">
            {/* Title & Plate */}
            <div className="space-y-2.5">
              <h1 className="font-display text-2xl font-bold text-white leading-tight tracking-tight">
                {bike.make} {bike.model}
              </h1>
              <div className="flex items-center gap-2 flex-wrap">
                <RegPlateBadge regNo={bike.regNo} size="md" />
                <span className="text-xs font-bold text-slate-300 bg-white/[0.06] border border-white/10 px-2.5 py-1 rounded-md">
                  {bike.year} Model
                </span>
                {bike.ownershipCount ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-300 bg-sky-500/12 border border-sky-400/25 px-2.5 py-1 rounded-md">
                    <UserCheck size={12} /> {formatOwnership(bike.ownershipCount)}
                  </span>
                ) : null}
                {bike.purchaseMode && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-md border",
                      bike.purchaseMode === "cash"
                        ? "bg-emerald-500/12 border-emerald-400/25 text-emerald-300"
                        : "bg-violet-500/12 border-violet-400/25 text-violet-300"
                    )}
                  >
                    {bike.purchaseMode === "cash" ? (
                      <Banknote size={12} />
                    ) : (
                      <Landmark size={12} />
                    )}
                    {bike.purchaseMode === "cash" ? "On Cash" : "Finance"}
                  </span>
                )}
              </div>
            </div>

            {/* Bento Quick Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-black/30 p-3.5 rounded-2xl border border-white/[0.07]">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1.5 flex items-center gap-1">
                  <Gauge size={11} className="text-sky-400" /> Odometer
                </p>
                <p className="font-display text-lg font-bold text-white tabular-nums">
                  {bike.kmDriven.toLocaleString("en-IN")}{" "}
                  <span className="text-xs font-sans text-slate-400">km</span>
                </p>
              </div>
              <div className="bg-emerald-500/[0.08] p-3.5 rounded-2xl border border-emerald-400/20">
                <p className="text-[9px] font-bold text-emerald-300/80 uppercase tracking-[0.2em] mb-1.5">
                  Total Cost Base
                </p>
                <p className="font-display text-lg font-bold text-emerald-300 flex items-center tabular-nums">
                  <IndianRupee size={15} className="mr-0.5" />
                  {actualTotalCost.toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            {/* Acquisition Details */}
            <div className="border-t border-white/[0.08] pt-4">
              <h3 className="font-display text-sm font-bold text-white mb-3">
                Acquisition Details
              </h3>
              <div className="flex flex-col gap-2.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-medium">Purchased On</span>
                  <span className="text-slate-100 font-bold">
                    {new Date(bike.purchaseDate).toLocaleDateString("en-GB")}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-medium">Seller Name</span>
                  <span className="text-slate-100 font-bold">
                    {bike.sellerName || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-medium">Seller Phone</span>
                  <span className="text-sky-400 font-bold flex items-center gap-1 tabular-nums">
                    {bike.sellerPhone ? (
                      <>
                        <Phone size={12} /> {bike.sellerPhone}
                      </>
                    ) : (
                      "N/A"
                    )}
                  </span>
                </div>
                <div className="flex justify-between items-center mt-1 pt-2.5 border-t border-dashed border-white/10">
                  <span className="text-slate-400 font-medium">Base Purchase Price</span>
                  <span className="font-display text-sm font-bold text-white flex items-center tabular-nums">
                    <IndianRupee size={12} className="text-slate-400" />
                    {bike.purchasePrice.toLocaleString("en-IN")}
                  </span>
                </div>
                {bike.pendingChallan > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 font-medium">Pending Challan</span>
                    <span className="text-rose-400 font-bold flex items-center tabular-nums">
                      +<IndianRupee size={11} />
                      {bike.pendingChallan.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}
                <HoldAmountSection
                  bike={bike}
                  onSave={async (updates) => {
                    if (!id) return;
                    await updateBike(id, updates);
                    setBike((prev) => (prev ? { ...prev, ...updates } : prev));
                  }}
                />
              </div>
            </div>

            {/* Expenses Section */}
            <div className="border-t border-white/[0.08] pt-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-display text-sm font-bold text-white">
                  Reconditioning / Expenses
                </h3>
                {bike.status === "in-stock" && (
                  <button
                    onClick={openAddExpenseModal}
                    className="flex items-center gap-1 text-[10px] font-bold bg-orange-500/15 hover:bg-orange-500/25 text-orange-300 px-2.5 py-1.5 rounded-xl border border-orange-400/30 cursor-pointer transition-all active:scale-95"
                  >
                    <Plus size={12} /> Add Expense
                  </button>
                )}
              </div>

              {!bike.expenses || bike.expenses.length === 0 ? (
                <p className="text-xs font-medium text-slate-500 italic">
                  No extra expenses recorded.
                </p>
              ) : (
                <div className="space-y-2">
                  {bike.expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="flex justify-between items-center p-3 rounded-2xl bg-black/30 border border-white/[0.07] gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-orange-500/15 border border-orange-400/25 text-orange-400 flex items-center justify-center shrink-0">
                          <Wrench size={14} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {exp.description}
                          </p>
                          <p className="text-[9px] font-semibold text-slate-500 uppercase tracking-widest mt-0.5">
                            {new Date(exp.date).toLocaleDateString("en-GB")}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-display font-bold text-white flex items-center text-xs mr-1 tabular-nums">
                          <IndianRupee size={11} className="text-slate-400" />
                          {exp.amount.toLocaleString("en-IN")}
                        </span>
                        <button
                          onClick={() => openEditExpenseModal(exp)}
                          className="w-7 h-7 rounded-lg bg-sky-500/15 border border-sky-400/25 text-sky-400 flex items-center justify-center cursor-pointer hover:bg-sky-500/25 transition-colors"
                          title="Edit Expense"
                        >
                          <Edit size={12} />
                        </button>
                        <button
                          onClick={() => setExpenseToDelete(exp)}
                          className="w-7 h-7 rounded-lg bg-rose-500/15 border border-rose-400/25 text-rose-400 flex items-center justify-center cursor-pointer hover:bg-rose-500/25 transition-colors"
                          title="Delete Expense"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="flex justify-between items-center text-xs font-bold pt-2 text-slate-300">
                    <span>Total Extra Spend</span>
                    <span className="font-display text-sm text-rose-400 flex items-center tabular-nums">
                      <IndianRupee size={12} />
                      {totalExpenses.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Documents Showcase */}
            <div className="border-t border-white/[0.08] pt-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-display text-sm font-bold text-white">Documents</h3>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  {bikeDocuments.length}{" "}
                  {bikeDocuments.length === 1 ? "Doc" : "Docs"}
                </span>
              </div>

              {bikeDocuments.length === 0 ? (
                <p className="text-xs font-medium text-slate-500 italic">
                  No documents uploaded.
                </p>
              ) : (
                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                  {bikeDocuments.map((docItem) => (
                    <div
                      key={docItem.id}
                      className="shrink-0 w-24 flex flex-col gap-1.5 group"
                    >
                      <div
                        onClick={() =>
                          setViewDoc({
                            id: docItem.id,
                            url: docItem.url,
                            title: docItem.name,
                          })
                        }
                        className="w-full h-16 rounded-xl border border-white/12 bg-[#0e1017] overflow-hidden cursor-pointer group-hover:border-orange-400/50 transition-all"
                      >
                        <img
                          src={docItem.url}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          alt={docItem.name}
                        />
                      </div>
                      <p className="text-[10px] font-bold text-slate-300 text-center uppercase truncate">
                        {docItem.name}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Notes */}
            {bike.notes && (
              <div className="bg-amber-500/[0.08] p-4 rounded-2xl border border-amber-400/20">
                <p className="text-[9px] font-bold text-amber-400 uppercase tracking-[0.2em] mb-1">
                  Important Notes
                </p>
                <p className="text-xs font-medium text-amber-100/90 leading-relaxed">
                  {bike.notes}
                </p>
              </div>
            )}

            {/* Deal Summary (Sold Bikes) */}
            {bike.status === "sold" && bike.customer && (
              <div className="relative overflow-hidden bg-gradient-to-br from-[#0f261e] via-[#10181b] to-[#0e1017] p-5 rounded-[1.5rem] text-white border border-emerald-400/25 shadow-xl">
                <div className="absolute -top-10 -right-10 w-36 h-36 bg-emerald-500/20 rounded-full blur-[50px] pointer-events-none" />
                <h3 className="relative font-display text-sm font-bold text-white mb-4 flex items-center gap-2">
                  <CheckCircle size={16} className="text-emerald-400" /> Deal Summary
                </h3>
                <div className="relative space-y-2.5 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Total Invested (Cost)</span>
                    <span className="text-slate-200 font-bold flex items-center tabular-nums">
                      <IndianRupee size={12} />
                      {actualTotalCost.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-b border-white/10 pb-2.5">
                    <span className="text-slate-400">Final Sold Price</span>
                    <span className="font-display text-base font-bold text-white flex items-center tabular-nums">
                      <IndianRupee size={14} className="text-emerald-400" />
                      {bike.soldPrice?.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-emerald-200 font-bold">Net Profit</span>
                    <span
                      className={cn(
                        "font-display text-lg font-bold flex items-center tabular-nums",
                        bike.soldPrice! - actualTotalCost >= 0
                          ? "text-emerald-400"
                          : "text-rose-400"
                      )}
                    >
                      {bike.soldPrice! - actualTotalCost > 0 ? "+" : ""}
                      <IndianRupee size={14} />
                      {(bike.soldPrice! - actualTotalCost).toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="pt-2.5 mt-2 border-t border-white/10 space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Buyer Name</span>
                      <span className="font-bold text-white">{bike.customer.name}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Buyer Phone</span>
                      <span className="font-bold text-sky-300 tabular-nums">
                        {bike.customer.phone}
                      </span>
                    </div>
                    {bike.customer.address && (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Buyer Address</span>
                        <span className="text-right max-w-[60%] truncate text-slate-200 font-semibold">
                          {bike.customer.address}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Sold Date</span>
                      <span className="font-bold text-slate-200">
                        {new Date(bike.soldDate!).toLocaleDateString("en-GB")}
                      </span>
                    </div>
                    {bike.saleMode && (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Payment Mode</span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border",
                            bike.saleMode === "cash"
                              ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                              : "bg-violet-500/15 border-violet-400/30 text-violet-300"
                          )}
                        >
                          {bike.saleMode === "cash" ? (
                            <Banknote size={11} />
                          ) : (
                            <Landmark size={11} />
                          )}
                          {bike.saleMode === "cash" ? "On Cash" : "Finance"}
                          {bike.saleMode === "finance" && bike.financeProvider
                            ? ` • ${bike.financeProvider}`
                            : ""}
                        </span>
                      </div>
                    )}
                  </div>

                  {buyerDocuments.length > 0 && (
                    <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-col gap-2.5">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          Buyer Documents ({buyerDocuments.length})
                        </span>
                        <span className="text-[10px] font-bold text-emerald-400">
                          Tap to View / Edit
                        </span>
                      </div>
                      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                        {buyerDocuments.map((bDoc) => (
                          <div
                            key={bDoc.id}
                            className="shrink-0 w-24 flex flex-col gap-1.5"
                          >
                            <div
                              onClick={() =>
                                setViewDoc({
                                  id: bDoc.id,
                                  url: bDoc.url,
                                  title: bDoc.name,
                                  isBuyerDoc: true,
                                })
                              }
                              className="w-full h-16 rounded-xl border border-emerald-400/25 bg-black/40 overflow-hidden cursor-pointer hover:border-emerald-400 transition-colors"
                            >
                              <img
                                src={bDoc.url}
                                alt={bDoc.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <p className="text-[9px] font-bold text-slate-300 text-center uppercase truncate">
                              {bDoc.name}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      {bike.status === "in-stock" && (
        <div className="w-full shrink-0 bg-[#0b0d13]/92 backdrop-blur-xl border-t border-white/[0.08] p-3.5 z-40">
          <button
            onClick={() => setShowSoldModal(true)}
            className="w-full py-4 rounded-2xl btn-copper font-display font-bold text-sm flex justify-center items-center gap-2 border-none cursor-pointer"
          >
            <CheckCircle size={17} /> Mark as Sold & Finalize
          </button>
        </div>
      )}

      {bike.status === "sold" && (
        <div className="w-full shrink-0 bg-[#0b0d13]/92 backdrop-blur-xl border-t border-white/[0.08] p-3.5 z-40">
          <button
            onClick={() => setShowUnsoldAlert(true)}
            className="w-full py-3.5 rounded-2xl bg-amber-500/12 text-amber-300 border border-amber-400/30 font-display font-bold text-sm hover:bg-amber-500/20 transition-all flex justify-center items-center gap-2 cursor-pointer active:scale-[0.98]"
          >
            <RotateCcw size={16} /> Mark as Unsold (Revert to Stock)
          </button>
        </div>
      )}

      {/* SUCCESS ALERT */}
      <SuccessAlert
        isOpen={!!successAction}
        title={successAction?.title || ""}
        message={successAction?.message || ""}
      />

      {/* DELETE BIKE CONFIRM ALERT */}
      <ConfirmAlert
        isOpen={showDeleteAlert}
        title="Permanent Delete"
        message="Are you sure you want to permanently delete this bike? This action cannot be undone."
        confirmText="Yes, Delete"
        isDanger={true}
        isLoading={isProcessingAction}
        icon={<Trash2 size={26} />}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteAlert(false)}
      />

      {/* REVERT TO UNSOLD CONFIRM ALERT */}
      <ConfirmAlert
        isOpen={showUnsoldAlert}
        title="Mark as Unsold?"
        message="This will move the bike back to In-Stock inventory and clear the sale price & buyer details. Profit stats will update automatically."
        confirmText="Yes, Mark Unsold"
        isDanger={false}
        isLoading={isProcessingAction}
        icon={<RotateCcw size={26} />}
        onConfirm={handleRevertToUnsold}
        onCancel={() => setShowUnsoldAlert(false)}
      />

      {/* DELETE EXPENSE CONFIRM ALERT */}
      <ConfirmAlert
        isOpen={!!expenseToDelete}
        title="Delete Expense"
        message={`Remove "${expenseToDelete?.description}" (₹${expenseToDelete?.amount?.toLocaleString(
          "en-IN"
        )}) from expenses?`}
        confirmText="Delete"
        isDanger={true}
        isLoading={isProcessingAction}
        icon={<Trash2 size={26} />}
        onConfirm={handleDeleteExpense}
        onCancel={() => setExpenseToDelete(null)}
      />

      {/* DOCUMENT VIEWER MODAL (Portal + Full Viewport Fit) */}
      {viewDoc &&
        createPortal(
          <div className="fixed inset-0 z-[1000] h-[100dvh] w-full bg-black flex flex-col overflow-hidden animate-in fade-in duration-200">
            <div className="px-4 py-3.5 shrink-0 flex justify-between items-center text-white gap-2 border-b border-white/10 bg-black/90 backdrop-blur-md">
              <span className="font-display font-bold text-sm tracking-wide truncate">
                {viewDoc.title}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setShowDocEditor(true)}
                  disabled={isSavingEditedDoc}
                  className="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-full flex items-center gap-1.5 text-xs font-bold cursor-pointer border border-white/15 text-white transition-colors"
                >
                  {isSavingEditedDoc ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Crop size={14} />
                  )}
                  Edit
                </button>
                <button
                  onClick={() => handleDownloadImage(viewDoc.url, viewDoc.title)}
                  disabled={isDownloading}
                  className="px-3 py-2 btn-copper rounded-full flex items-center gap-1.5 text-xs font-bold cursor-pointer border-none"
                >
                  {isDownloading ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Download size={14} />
                  )}
                  Download
                </button>
                <button
                  onClick={() => setViewDoc(null)}
                  className="w-9 h-9 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center cursor-pointer border-none text-white"
                  aria-label="Close"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 w-full flex items-center justify-center p-3 overflow-hidden relative">
              {isSavingEditedDoc && (
                <div className="absolute inset-0 z-10 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center gap-2 text-white">
                  <Loader2 size={30} className="animate-spin text-orange-400" />
                  <span className="text-xs font-bold tracking-wide">
                    Saving edited document...
                  </span>
                </div>
              )}
              <img
                src={viewDoc.url}
                alt={viewDoc.title}
                className="max-w-full max-h-full w-auto h-auto object-contain rounded-xl select-none"
              />
            </div>
          </div>,
          document.body
        )}

      <DocumentEditorModal
        isOpen={showDocEditor && !!viewDoc}
        imageSrc={viewDoc?.url || ""}
        title={viewDoc?.title || "Edit Document"}
        onClose={() => setShowDocEditor(false)}
        onSave={handleLiveDocumentEditSave}
      />

      <DocumentEditorModal
        isOpen={!!activeEditingBuyerDoc}
        imageSrc={activeEditingBuyerDoc?.preview || ""}
        title={activeEditingBuyerDoc?.name || "Edit Buyer Document"}
        onClose={() => setEditingBuyerDocId(null)}
        onSave={handleSaveEditedBuyerDoc}
      />

      {/* FULL IMAGE GALLERY MODAL (Portal + Full Viewport Fit) */}
      {showGallery &&
        createPortal(
          <div className="fixed inset-0 z-[1000] h-[100dvh] w-full bg-black flex flex-col overflow-hidden animate-in fade-in duration-200">
            <div className="px-4 py-3.5 shrink-0 flex justify-between items-center text-white border-b border-white/10 bg-black/90 backdrop-blur-md">
              <span className="font-display font-bold text-sm">
                Gallery ({bike.images.length}{" "}
                {bike.images.length === 1 ? "Photo" : "Photos"})
              </span>
              <button
                onClick={() => setShowGallery(false)}
                className="w-9 h-9 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center cursor-pointer border-none text-white"
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>
            <div className="flex-1 min-h-0 w-full flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory no-scrollbar">
              {bike.images.map((img, idx) => (
                <div
                  key={idx}
                  className="w-full h-full shrink-0 snap-center flex flex-col items-center justify-center p-3 gap-3 overflow-hidden"
                >
                  <div className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
                    <img
                      src={img}
                      alt={`Bike ${idx + 1}`}
                      className="max-w-full max-h-full w-auto h-auto object-contain rounded-xl select-none"
                    />
                  </div>
                  <button
                    onClick={() => handleDownloadImage(img, `Photo_${idx + 1}`)}
                    disabled={isDownloading}
                    className="shrink-0 px-5 py-2.5 bg-white/12 hover:bg-white/20 backdrop-blur-md text-white rounded-full flex items-center gap-2 text-xs font-bold border border-white/20 cursor-pointer transition-colors"
                  >
                    {isDownloading ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Download size={15} />
                    )}
                    Download Photo {idx + 1}
                  </button>
                </div>
              ))}
            </div>
            {bike.images.length > 1 && (
              <div className="py-3 shrink-0 text-center text-[10px] font-bold text-slate-500 uppercase tracking-[0.22em]">
                Swipe left / right
              </div>
            )}
          </div>,
          document.body
        )}

      {/* ADD / EDIT EXPENSE MODAL */}
      {showExpenseModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in">
          <div className="w-full max-w-sm moto-card rounded-[2rem] p-5.5 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-display text-lg font-bold text-white">
                {editingExpenseId ? "Edit Expense" : "Add Expense"}
              </h2>
              <button
                onClick={closeExpenseModal}
                className="w-8 h-8 bg-white/[0.07] rounded-full flex items-center justify-center text-slate-300 border border-white/10 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveExpense} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                  Description
                </label>
                <input
                  type="text"
                  required
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Water Wash & Polish"
                  className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                  Amount Spent (₹)
                </label>
                <input
                  type="number"
                  required
                  value={expAmt}
                  onChange={(e) => setExpAmt(e.target.value)}
                  placeholder="₹"
                  className="w-full px-3.5 py-3 rounded-xl moto-input font-display text-xl font-bold"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 mt-1 rounded-2xl btn-copper font-display font-bold text-sm flex justify-center items-center cursor-pointer border-none"
              >
                {isSubmitting ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : editingExpenseId ? (
                  "Update Expense"
                ) : (
                  "Save Expense"
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MARK AS SOLD SHEET */}
      {showSoldModal && (
        <div className="absolute inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-3 animate-in fade-in duration-200">
          <div className="w-full max-w-md moto-card rounded-[2rem] overflow-hidden shadow-2xl flex flex-col max-h-[88vh] animate-in slide-in-from-bottom-10">
            <div className="px-5 py-4 border-b border-white/[0.08] flex justify-between items-center shrink-0">
              <h2 className="font-display text-lg font-bold text-white">Finalize Sale</h2>
              <button
                onClick={() => setShowSoldModal(false)}
                className="w-8 h-8 bg-white/[0.07] rounded-full flex items-center justify-center text-slate-300 border border-white/10 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto no-scrollbar">
              <form id="soldForm" onSubmit={handleMarkAsSold} className="space-y-4">
                <div className="bg-black/35 p-4 rounded-2xl border border-white/[0.08]">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-400 mb-3 pb-2 border-b border-white/[0.08]">
                    <span>Total Actual Cost Base</span>
                    <span className="text-white tabular-nums">
                      ₹{actualTotalCost.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                    Final Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    required
                    value={soldPrice}
                    onChange={(e) => setSoldPrice(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl moto-input font-display text-2xl font-bold"
                    placeholder="e.g. 55000"
                  />

                  {expectedProfit !== 0 && (
                    <div className="mt-3 flex justify-between items-center text-xs font-bold pt-3 border-t border-white/[0.08]">
                      <span className="text-slate-400">Net Profit Estimate</span>
                      <span
                        className={cn(
                          "font-display text-sm flex items-center tabular-nums",
                          expectedProfit >= 0 ? "text-emerald-400" : "text-rose-400"
                        )}
                      >
                        {expectedProfit > 0 ? "+" : ""}
                        <IndianRupee size={13} />
                        {expectedProfit.toLocaleString("en-IN")}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                    Sold Date
                  </label>
                  <input
                    type="date"
                    required
                    value={soldDate}
                    onChange={(e) => setSoldDate(e.target.value)}
                    className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold"
                  />
                </div>

                {/* Sale Payment Mode: On Cash / Finance */}
                <div className="space-y-2.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em]">
                    Payment Mode (On Cash / Finance)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSaleMode("cash")}
                      className={cn(
                        "py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition-all flex items-center justify-center gap-1.5 active:scale-95",
                        saleMode === "cash"
                          ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                          : "bg-white/[0.04] text-slate-400 border-white/10"
                      )}
                    >
                      <Banknote size={15} /> On Cash
                    </button>
                    <button
                      type="button"
                      onClick={() => setSaleMode("finance")}
                      className={cn(
                        "py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition-all flex items-center justify-center gap-1.5 active:scale-95",
                        saleMode === "finance"
                          ? "bg-violet-500/20 border-violet-400/40 text-violet-300"
                          : "bg-white/[0.04] text-slate-400 border-white/10"
                      )}
                    >
                      <Landmark size={15} /> Finance
                    </button>
                  </div>

                  {saleMode === "finance" && (
                    <input
                      type="text"
                      value={financeProvider}
                      onChange={(e) => setFinanceProvider(e.target.value)}
                      placeholder="Finance company (e.g. Bajaj, IDFC, Shriram...)"
                      className="w-full px-3.5 py-2.5 rounded-xl moto-input text-xs font-bold animate-in fade-in"
                    />
                  )}
                </div>

                <div className="space-y-3">
                  <h3 className="font-display text-sm font-bold text-white border-b border-white/[0.07] pb-2">
                    Buyer Information
                  </h3>
                  <div className="relative">
                    <User
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      type="text"
                      required
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full pl-10 pr-4 py-3 rounded-xl moto-input text-sm font-semibold"
                    />
                  </div>
                  <div className="relative">
                    <Phone
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      type="tel"
                      required
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="Phone Number"
                      className="w-full pl-10 pr-4 py-3 rounded-xl moto-input text-sm font-semibold tabular-nums"
                    />
                  </div>
                  <div className="relative">
                    <MapPin
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      type="text"
                      value={buyerAddress}
                      onChange={(e) => setBuyerAddress(e.target.value)}
                      placeholder="City / Address"
                      className="w-full pl-10 pr-4 py-3 rounded-xl moto-input text-sm font-semibold"
                    />
                  </div>
                </div>

                {/* Multiple Buyer Images */}
                <div className="space-y-2.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em]">
                      Buyer ID / Documents ({buyerDocs.length})
                    </label>
                    <span className="text-[10px] font-medium text-slate-500">
                      Multiple allowed
                    </span>
                  </div>

                  {buyerDocs.length > 0 && (
                    <div className="space-y-2">
                      {buyerDocs.map((bDoc, idx) => (
                        <div
                          key={bDoc.id}
                          className="flex items-center gap-2 p-2 rounded-xl bg-black/30 border border-white/10"
                        >
                          <button
                            type="button"
                            onClick={() => setEditingBuyerDocId(bDoc.id)}
                            className="relative w-11 h-11 rounded-lg overflow-hidden border border-white/15 shrink-0 bg-[#0e1017] p-0 cursor-pointer"
                            title="Crop or Mark"
                          >
                            <img
                              src={bDoc.preview}
                              alt={`Buyer doc ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                            {bDoc.isEdited && (
                              <span className="absolute bottom-0 inset-x-0 bg-emerald-600 text-white text-[7px] font-extrabold text-center uppercase">
                                Edited
                              </span>
                            )}
                          </button>

                          <input
                            type="text"
                            value={bDoc.name}
                            onChange={(e) =>
                              handleBuyerDocNameChange(bDoc.id, e.target.value)
                            }
                            placeholder="Label (e.g. Aadhaar, Delivery...)"
                            className="flex-1 min-w-0 px-3 py-2 rounded-lg moto-input text-xs font-bold"
                          />

                          <button
                            type="button"
                            onClick={() => setEditingBuyerDocId(bDoc.id)}
                            className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-400/25 text-sky-400 flex items-center justify-center cursor-pointer shrink-0"
                            title="Crop / Draw"
                          >
                            <Crop size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => removeBuyerDoc(bDoc.id)}
                            className="w-8 h-8 rounded-lg bg-rose-500/15 border border-rose-400/25 text-rose-400 flex items-center justify-center cursor-pointer shrink-0"
                            title="Remove"
                          >
                            <X size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="relative w-full py-4 rounded-2xl border-2 border-dashed border-white/15 bg-white/[0.025] hover:border-orange-500/40 hover:bg-orange-500/[0.05] flex flex-col items-center justify-center text-slate-400 hover:text-orange-300 transition-all cursor-pointer">
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleBuyerDocsSelect}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <ImagePlus size={19} className="mb-1" />
                    <span className="text-xs font-bold text-slate-200">
                      + Add Buyer Photos / ID Proofs
                    </span>
                    <span className="text-[10px] font-medium text-slate-500 mt-0.5">
                      Select one or multiple images
                    </span>
                  </div>
                </div>
              </form>
            </div>

            <div className="p-4 border-t border-white/[0.08] shrink-0">
              <button
                form="soldForm"
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 rounded-2xl btn-copper font-display font-bold text-sm flex justify-center items-center gap-2 border-none cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" /> Finalizing Sale...
                  </>
                ) : (
                  "Confirm Sale"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {isSavingEditedDoc && (
        <BikeLoader variant="fullscreen" label="Saving edited document..." />
      )}
    </div>
  );
}
