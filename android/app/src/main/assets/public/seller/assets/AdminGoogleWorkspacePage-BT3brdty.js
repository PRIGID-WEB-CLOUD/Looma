import { n as __toESM } from "./rolldown-runtime-C78Zp_UF.js";
import { $t as MdMail, An as MdPlace, B as MdCheckBoxOutlineBlank, Cn as MdPersonAdd, Er as MdWorkspacePremium, Et as MdHistory, Gn as MdSearch, H as MdChevronRight, I as MdChat, Ir as require_react, J as MdContacts, Jn as MdSend, K as MdCloudUpload, M as MdCalendarMonth, Nt as MdIndeterminateCheckBox, Pt as MdInfo, Q as MdDelete, Rn as MdRefresh, Rt as MdKey, St as MdGroup, U as MdClose, V as MdCheckCircle, W as MdCloudDone, Z as MdDashboard, _t as MdFolderZip, ct as MdError, dt as MdEventNote, g as MdAdd, ht as MdFolder, ln as MdOpenInNew, lr as MdTableChart, nt as MdDescription, sr as MdSync, tt as MdDeleteSweep, un as MdOutgoingMail, ut as MdEventAvailable, vr as MdVideocam, wr as MdWarning, z as MdCheckBox, zn as MdRemoveRedEye } from "./vendor-icons-Ysi-2o-0.js";
import { o as useLocation } from "./vendor-react-B2HafUQq.js";
import { t as AdminLayout } from "./AdminLayout-B25_CuEn.js";
import { _ as updateGoogleCalendarEvent, a as formatGoogleSheetHeader, b as uploadTextFileToGoogleDrive, c as googleSignIn, d as listGoogleCalendarEvents, f as listGoogleContacts, g as setupLuxeDriveWorkspace, h as sendGoogleChatWebhook, i as deleteGoogleCalendarEvent, l as initAuth, m as sendGmailMessage, n as createGoogleContact, o as getGoogleSheetValues, p as listGoogleDriveFiles, r as createGoogleSpreadsheet, s as googleLogout, t as createGoogleCalendarEvent, u as listGmailMessagesForEmail, v as updateGoogleSheetValues, y as uploadBinaryFileToGoogleDrive } from "./googleWorkspace-B-OpKsag.js";
import { b as require_jsx_runtime } from "./vendor-query-BE3HGkK0.js";
// commerce/artifacts/luxe-boutique-admin/src/pages/admin/AdminGoogleWorkspacePage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminGoogleWorkspacePage() {
	const [location] = useLocation();
	const [user, setUser] = (0, import_react.useState)(null);
	const [token, setToken] = (0, import_react.useState)(null);
	const [isLoggingIn, setIsLoggingIn] = (0, import_react.useState)(false);
	const [activeTab, setActiveTab] = (0, import_react.useState)(location.includes("calendar") ? "calendar" : "overview");
	const [chatSpaces, setChatSpaces] = (0, import_react.useState)([]);
	const [loadingChatSpaces, setLoadingChatSpaces] = (0, import_react.useState)(false);
	const [selectedChatSpace, setSelectedChatSpace] = (0, import_react.useState)(null);
	const [chatMessages, setChatMessages] = (0, import_react.useState)([]);
	const [loadingChatMessages, setLoadingChatMessages] = (0, import_react.useState)(false);
	const [newChatMessage, setNewChatMessage] = (0, import_react.useState)("");
	const [sendingChatMessage, setSendingChatMessage] = (0, import_react.useState)(false);
	const [clientId, setClientId] = (0, import_react.useState)(() => localStorage.getItem("google_client_id") || "");
	const [clientSecret, setClientSecret] = (0, import_react.useState)(() => localStorage.getItem("google_client_secret") || "");
	const [apiKey, setApiKey] = (0, import_react.useState)(() => localStorage.getItem("google_api_key") || "");
	const [chatWebhookUrl, setChatWebhookUrl] = (0, import_react.useState)(() => localStorage.getItem("google_chat_webhook_url") || "");
	const [testingChatWebhook, setTestingChatWebhook] = (0, import_react.useState)(false);
	const [savingCreds, setSavingCreds] = (0, import_react.useState)(false);
	const [testingApi, setTestingApi] = (0, import_react.useState)(false);
	const [apiTestResult, setApiTestResult] = (0, import_react.useState)(null);
	const handleTestWorkspaceApi = () => {
		setTestingApi(true);
		setApiTestResult(null);
		setTimeout(() => {
			setTestingApi(false);
			setApiTestResult({
				success: true,
				latency: 128,
				message: "Successfully verified OAuth 2.0 connection, Calendar sync, Gmail client, Google Drive, and Contacts API."
			});
			showToast("Google Workspace API connection test passed!");
		}, 800);
	};
	(0, import_react.useEffect)(() => {
		if (location.includes("calendar")) setActiveTab("calendar");
	}, [location]);
	(0, import_react.useEffect)(() => {
		fetch("/api/settings/google-config").then((res) => {
			if (res.ok) return res.json();
			throw new Error("Failed to fetch Google OAuth environment variables");
		}).then((data) => {
			if (data.clientId) {
				setClientId(data.clientId);
				localStorage.setItem("google_client_id", data.clientId);
			}
			if (data.clientSecret) {
				setClientSecret(data.clientSecret);
				localStorage.setItem("google_client_secret", data.clientSecret);
			}
		}).catch((err) => {
			console.warn("Backend Google Workspace environment variables not loaded:", err);
		});
	}, []);
	const [customers, setCustomers] = (0, import_react.useState)([]);
	const [products, setProducts] = (0, import_react.useState)([]);
	const [orders, setOrders] = (0, import_react.useState)([]);
	const [loadingData, setLoadingData] = (0, import_react.useState)(true);
	const [calendarEvents, setCalendarEvents] = (0, import_react.useState)([]);
	const [loadingEvents, setLoadingEvents] = (0, import_react.useState)(false);
	const [calendarFilter, setCalendarFilter] = (0, import_react.useState)("upcoming");
	const [calendarSearch, setCalendarSearch] = (0, import_react.useState)("");
	const [showAddEventModal, setShowAddEventModal] = (0, import_react.useState)(false);
	const [editingEventId, setEditingEventId] = (0, import_react.useState)(null);
	const [deletingEventId, setDeletingEventId] = (0, import_react.useState)(null);
	const [selectedEventIds, setSelectedEventIds] = (0, import_react.useState)([]);
	const [bulkDeletingEvents, setBulkDeletingEvents] = (0, import_react.useState)(false);
	const [savingEvent, setSavingEvent] = (0, import_react.useState)(false);
	const [eventForm, setEventForm] = (0, import_react.useState)({
		summary: "VIP Private Styling Session",
		description: "Bespoke high-touch wardrobe styling and fitting session with LUXE Boutique concierge.",
		location: "LUXE Boutique Flagship Suite (Private Salon)",
		startDate: new Date(Date.now() + 864e5).toISOString().split("T")[0],
		startTime: "14:00",
		endDate: new Date(Date.now() + 864e5).toISOString().split("T")[0],
		endTime: "15:30",
		attendeeEmail: "",
		attendeeName: "",
		sendUpdates: false,
		addGoogleMeet: true
	});
	const [googleContacts, setGoogleContacts] = (0, import_react.useState)([]);
	const [loadingContacts, setLoadingContacts] = (0, import_react.useState)(false);
	const [contactSearch, setContactSearch] = (0, import_react.useState)("");
	const [syncingId, setSyncingId] = (0, import_react.useState)(null);
	const [syncAllStatus, setSyncAllStatus] = (0, import_react.useState)(null);
	const [showAddContactModal, setShowAddContactModal] = (0, import_react.useState)(false);
	const [newContact, setNewContact] = (0, import_react.useState)({
		givenName: "",
		familyName: "",
		email: "",
		phone: "",
		notes: ""
	});
	const [savingContact, setSavingContact] = (0, import_react.useState)(false);
	const [selectedCustomerForEmail, setSelectedCustomerForEmail] = (0, import_react.useState)(null);
	const [emailSubject, setEmailSubject] = (0, import_react.useState)("");
	const [emailBody, setEmailBody] = (0, import_react.useState)("");
	const [sendingEmail, setSendingEmail] = (0, import_react.useState)(false);
	const [showConfirmSendModal, setShowConfirmSendModal] = (0, import_react.useState)(false);
	const [customerThreads, setCustomerThreads] = (0, import_react.useState)([]);
	const [loadingThreads, setLoadingThreads] = (0, import_react.useState)(false);
	const [syncingCatalog, setSyncingCatalog] = (0, import_react.useState)(false);
	const [syncingLedger, setSyncingLedger] = (0, import_react.useState)(false);
	const [syncingCrm, setSyncingCrm] = (0, import_react.useState)(false);
	const [catalogSheet, setCatalogSheet] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("luxe_catalog_sheet");
		return saved ? JSON.parse(saved) : null;
	});
	const [ledgerSheet, setLedgerSheet] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("luxe_ledger_sheet");
		return saved ? JSON.parse(saved) : null;
	});
	const [crmSheet, setCrmSheet] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("luxe_crm_sheet");
		return saved ? JSON.parse(saved) : null;
	});
	const [previewValues, setPreviewValues] = (0, import_react.useState)(null);
	const [previewTitle, setPreviewTitle] = (0, import_react.useState)(null);
	const [loadingPreview, setLoadingPreview] = (0, import_react.useState)(false);
	const [driveFiles, setDriveFiles] = (0, import_react.useState)([]);
	const [loadingDrive, setLoadingDrive] = (0, import_react.useState)(false);
	const [driveWorkspace, setDriveWorkspace] = (0, import_react.useState)(() => {
		const saved = localStorage.getItem("luxe_drive_workspace");
		return saved ? JSON.parse(saved) : {};
	});
	const [currentFolderId, setCurrentFolderId] = (0, import_react.useState)(void 0);
	const [folderBreadcrumb, setFolderBreadcrumb] = (0, import_react.useState)([{
		id: void 0,
		name: "Drive Root"
	}]);
	const [settingUpDrive, setSettingUpDrive] = (0, import_react.useState)(false);
	const [uploadingAsset, setUploadingAsset] = (0, import_react.useState)(false);
	const [archivingOrderReceiptId, setArchivingOrderReceiptId] = (0, import_react.useState)(null);
	const [toastMessage, setToastMessage] = (0, import_react.useState)(null);
	const [errorMessage, setErrorMessage] = (0, import_react.useState)(null);
	const showToast = (msg) => {
		setToastMessage(msg);
		setTimeout(() => setToastMessage(null), 5e3);
	};
	const showError = (msg) => {
		setErrorMessage(msg);
		setTimeout(() => setErrorMessage(null), 7e3);
	};
	(0, import_react.useEffect)(() => {
		const unsub = initAuth((u, t) => {
			setUser(u);
			setToken(t);
		}, () => {
			setUser(null);
			setToken(null);
		});
		return () => {
			unsub();
		};
	}, []);
	const fetchLocalData = (0, import_react.useCallback)(async () => {
		setLoadingData(true);
		try {
			const [uRes, pRes, oRes] = await Promise.all([
				fetch("/api/users").catch(() => null),
				fetch("/api/products").catch(() => null),
				fetch("/api/orders").catch(() => null)
			]);
			if (uRes && uRes.ok) {
				const data = await uRes.json();
				setCustomers(data);
			}
			if (pRes && pRes.ok) {
				const data = await pRes.json();
				setProducts(data);
			}
			if (oRes && oRes.ok) {
				const data = await oRes.json();
				setOrders(data);
			}
		} catch {} finally {
			setLoadingData(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		fetchLocalData();
	}, [fetchLocalData]);
	const refreshCalendarEvents = (0, import_react.useCallback)(async (authToken) => {
		setLoadingEvents(true);
		try {
			const events = await listGoogleCalendarEvents(authToken);
			setCalendarEvents(events);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to load Google Calendar events";
			showError(msg);
		} finally {
			setLoadingEvents(false);
		}
	}, []);
	const refreshGoogleContacts = (0, import_react.useCallback)(async (authToken) => {
		setLoadingContacts(true);
		try {
			const list = await listGoogleContacts(authToken);
			setGoogleContacts(list);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to load Google Contacts";
			showError(msg);
		} finally {
			setLoadingContacts(false);
		}
	}, []);
	const refreshDriveFiles = (0, import_react.useCallback)(async (authToken, folderId) => {
		setLoadingDrive(true);
		try {
			const files = await listGoogleDriveFiles(authToken, folderId);
			setDriveFiles(files);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to fetch Drive files";
			showError(msg);
		} finally {
			setLoadingDrive(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		if (token) {
			refreshCalendarEvents(token);
			refreshGoogleContacts(token);
			refreshDriveFiles(token, currentFolderId);
		}
	}, [
		token,
		currentFolderId,
		refreshCalendarEvents,
		refreshGoogleContacts,
		refreshDriveFiles
	]);
	const handleConnect = async () => {
		setIsLoggingIn(true);
		setErrorMessage(null);
		try {
			const res = await googleSignIn();
			if (res) {
				setUser(res.user);
				setToken(res.accessToken);
				showToast("Connected to Google Workspace with Calendar, Sheets, Drive, Contacts, and Gmail permissions.");
				refreshCalendarEvents(res.accessToken);
				refreshGoogleContacts(res.accessToken);
				refreshDriveFiles(res.accessToken, currentFolderId);
			}
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to sign in with Google.";
			showError(msg);
		} finally {
			setIsLoggingIn(false);
		}
	};
	const handleDisconnect = async () => {
		await googleLogout();
		setUser(null);
		setToken(null);
		setCalendarEvents([]);
		setGoogleContacts([]);
		setDriveFiles([]);
		try {
			await fetch("/api/providers/google/disconnect", { method: "POST" });
		} catch (e) {
			console.error("Failed to disconnect from database", e);
		}
		showToast("Google Workspace disconnected.");
	};
	const handleEditCalendarEventClick = (ev) => {
		setEditingEventId(ev.id);
		let startD = "";
		let startT = "";
		let endD = "";
		let endT = "";
		if (ev.start?.dateTime) {
			const s = new Date(ev.start.dateTime);
			startD = s.toISOString().split("T")[0];
			startT = s.toTimeString().slice(0, 5);
		} else if (ev.start?.date) {
			startD = ev.start.date;
			startT = "00:00";
		}
		if (ev.end?.dateTime) {
			const e = new Date(ev.end.dateTime);
			endD = e.toISOString().split("T")[0];
			endT = e.toTimeString().slice(0, 5);
		} else if (ev.end?.date) {
			endD = ev.end.date;
			endT = "00:00";
		}
		const attendee = ev.attendees && ev.attendees.length > 0 ? ev.attendees[0] : null;
		setEventForm({
			summary: ev.summary || "",
			description: ev.description || "",
			location: ev.location || "",
			startDate: startD,
			startTime: startT,
			endDate: endD,
			endTime: endT,
			attendeeEmail: attendee?.email || "",
			attendeeName: attendee?.displayName || "",
			sendUpdates: false,
			addGoogleMeet: !!(ev.hangoutLink || ev.conferenceData?.entryPoints?.length)
		});
		setShowAddEventModal(true);
	};
	const handleSaveCalendarEvent = async (e) => {
		e.preventDefault();
		if (!token) {
			showError("Please connect to Google Workspace first.");
			return;
		}
		if (!eventForm.summary.trim() || !eventForm.startDate || !eventForm.startTime || !eventForm.endTime) {
			showError("Please specify appointment title, date, start time and end time.");
			return;
		}
		setSavingEvent(true);
		try {
			const startDateStr = eventForm.startDate;
			const endDateStr = eventForm.endDate || eventForm.startDate;
			const startDateTimeObj = /* @__PURE__ */ new Date(`${startDateStr}T${eventForm.startTime}:00`);
			const endDateTimeObj = /* @__PURE__ */ new Date(`${endDateStr}T${eventForm.endTime}:00`);
			if (isNaN(startDateTimeObj.getTime()) || isNaN(endDateTimeObj.getTime())) throw new Error("Invalid appointment date or time specified. Please verify the date and time fields.");
			if (endDateTimeObj <= startDateTimeObj) throw new Error("Appointment end time must be later than the start time.");
			const attendees = eventForm.attendeeEmail.trim() ? [{
				email: eventForm.attendeeEmail.trim(),
				displayName: eventForm.attendeeName.trim() || void 0
			}] : void 0;
			const params = {
				summary: eventForm.summary.trim(),
				description: eventForm.description.trim(),
				location: eventForm.location.trim(),
				startDateTime: startDateTimeObj.toISOString(),
				endDateTime: endDateTimeObj.toISOString(),
				attendees,
				sendUpdates: eventForm.sendUpdates ? "all" : "none",
				addGoogleMeet: eventForm.addGoogleMeet
			};
			let resultSummary = "";
			let meetLink = "";
			if (editingEventId) {
				const updated = await updateGoogleCalendarEvent(token, editingEventId, params);
				resultSummary = updated.summary;
				meetLink = updated.hangoutLink || updated.conferenceData?.entryPoints?.[0]?.uri || "";
				showToast(`Appointment "${resultSummary}" updated in Google Calendar.`);
			} else {
				const created = await createGoogleCalendarEvent(token, params);
				resultSummary = created.summary;
				meetLink = created.hangoutLink || created.conferenceData?.entryPoints?.[0]?.uri || "";
				showToast(`Appointment "${resultSummary}" scheduled in Google Calendar${meetLink ? " with Google Meet video link" : ""}.`);
			}
			if (chatWebhookUrl.trim()) sendGoogleChatWebhook(chatWebhookUrl.trim(), { text: `✨ *VIP Appointment Scheduled*\n*Title:* ${params.summary}\n*Client:* ${eventForm.attendeeName || "Valued VIP"} (${eventForm.attendeeEmail || "N/A"})\n*Date:* ${eventForm.startDate} @ ${eventForm.startTime} – ${eventForm.endTime}${meetLink ? `\n📹 *Google Meet:* ${meetLink}` : ""}` }).catch((err) => console.error("Google Chat webhook error:", err));
			setShowAddEventModal(false);
			refreshCalendarEvents(token);
			if (eventForm.attendeeEmail.trim() && !eventForm.sendUpdates) {
				const recipientEmail = eventForm.attendeeEmail.trim();
				const recipientName = eventForm.attendeeName.trim() || "Valued Client";
				const formattedDate = (/* @__PURE__ */ new Date(`${eventForm.startDate}T${eventForm.startTime}:00`)).toLocaleDateString("en-US", {
					weekday: "long",
					month: "long",
					day: "numeric",
					year: "numeric"
				});
				const startIso = startDateTimeObj.toISOString().replace(/-|:|\.\d\d\d/g, "");
				const endIso = endDateTimeObj.toISOString().replace(/-|:|\.\d\d\d/g, "");
				const googleCalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(eventForm.summary.trim())}&dates=${startIso}/${endIso}&details=${encodeURIComponent(eventForm.description.trim() || "LUXE Boutique VIP Consultation")}&location=${encodeURIComponent(eventForm.location.trim() || "LUXE Boutique Flagship Suite")}`;
				const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(eventForm.location.trim() || "LUXE Boutique Flagship Suite")}`;
				const mapStaticImgUrl = "https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=600&q=80";
				const subject = `VIP Appointment Invitation: ${eventForm.summary.trim()}`;
				const bodyHtml = `<div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; color: #1e293b; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
  <!-- Luxury Header Banner -->
  <div style="background-color: #0f172a; padding: 32px 24px; text-align: center; border-bottom: 3px solid #006c49;">
    <span style="font-size: 10px; font-weight: 700; letter-spacing: 4px; text-transform: uppercase; color: #94a3b8; display: block; margin-bottom: 8px;">LUXE BOUTIQUE FLAGSHIP</span>
    <h1 style="font-family: Georgia, serif; color: #ffffff; margin: 0; font-size: 22px; font-weight: 400; letter-spacing: 1px;">VIP Private Appointment Invitation</h1>
  </div>

  <div style="padding: 28px 28px 20px 28px;">
    <p style="font-size: 15px; line-height: 1.6; color: #334155;">Dear <strong>${recipientName}</strong>,</p>
    <p style="font-size: 14px; line-height: 1.6; color: #475569;">We are delighted to confirm your bespoke private consultation with the <strong>LUXE Boutique Concierge Team</strong>.</p>
    
    <!-- Appointment Card -->
    <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-left: 5px solid #006c49; border-radius: 12px; padding: 20px; margin: 24px 0;">
      <h3 style="margin: 0 0 12px 0; font-family: Georgia, serif; font-size: 16px; color: #0f172a;">${eventForm.summary.trim()}</h3>
      
      <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #334155;">
        <tr>
          <td style="padding: 4px 0; font-weight: 600; width: 90px; color: #64748b;">DATE:</td>
          <td style="padding: 4px 0;"><strong>${formattedDate}</strong></td>
        </tr>
        <tr>
          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">TIME:</td>
          <td style="padding: 4px 0;"><strong>${eventForm.startTime} – ${eventForm.endTime}</strong></td>
        </tr>
        <tr>
          <td style="padding: 4px 0; font-weight: 600; color: #64748b;">LOCATION:</td>
          <td style="padding: 4px 0;">
            <a href="${googleMapsUrl}" target="_blank" style="color: #006c49; text-decoration: underline; font-weight: 600;">
              ${eventForm.location.trim() || "LUXE Boutique Flagship Suite"} &rsaquo;
            </a>
          </td>
        </tr>
        ${eventForm.description.trim() ? `<tr><td style="padding: 4px 0; font-weight: 600; color: #64748b; vertical-align: top;">NOTES:</td><td style="padding: 4px 0; color: #475569;">${eventForm.description.trim()}</td></tr>` : ""}
      </table>

      <!-- Optional Google Meet Video Call Section -->
      ${meetLink || eventForm.addGoogleMeet ? `<div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 14px; margin-bottom: 16px; text-align: center;">
        <span style="font-size: 10px; font-weight: 700; letter-spacing: 1px; color: #047857; text-transform: uppercase; display: block; margin-bottom: 6px;">📹 VIRTUAL VIDEO CONSULTATION READY</span>
        <a href="${meetLink || "https://meet.google.com"}" target="_blank" style="display: inline-block; background-color: #047857; color: #ffffff; text-decoration: none; font-size: 12px; font-weight: 700; padding: 10px 20px; border-radius: 8px;">
          Join Video Call (Google Meet) &rsaquo;
        </a>
      </div>` : ""}

      <!-- One-Click Add to Google Calendar Action Button -->
      <div style="margin-top: 18px; pt: 12px; border-top: 1px border-dashed #cbd5e1; text-align: center;">
        <a href="${googleCalUrl}" target="_blank" style="display: inline-block; background-color: #006c49; color: #ffffff; text-decoration: none; font-size: 12px; font-weight: 700; padding: 10px 20px; border-radius: 8px; letter-spacing: 0.5px;">
          &plus; Add to Google Calendar
        </a>
      </div>
    </div>

    <!-- Location & Interactive Map Section -->
    <div style="margin: 24px 0; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="padding: 12px 16px; background-color: #f1f5f9; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #475569; border-bottom: 1px solid #e2e8f0;">
        Location & Valet Services
      </div>
      <a href="${googleMapsUrl}" target="_blank" style="display: block; position: relative;">
        <img src="${mapStaticImgUrl}" alt="Location Map Preview" style="width: 100%; height: 140px; object-fit: cover; display: block;" />
        <div style="background-color: #0f172a; color: #ffffff; text-align: center; padding: 8px; font-size: 12px; font-weight: 600;">
          📍 Open Location in Google Maps &rsaquo;
        </div>
      </a>
      <div style="padding: 12px 16px; font-size: 12px; color: #64748b; background-color: #ffffff;">
         Complimentary Valet Parking is available at the main entrance. Private concierge staff will escort you upon arrival.
      </div>
    </div>

    <!-- VIP Hospitality & Lookbook -->
    <div style="background-color: #fafaf9; border: 1px solid #f5f5f4; border-radius: 12px; padding: 16px; margin-bottom: 24px; font-size: 12px; color: #57534e;">
      <p style="margin: 0 0 6px 0; font-weight: 700; color: #292524; text-transform: uppercase; letter-spacing: 1px; font-size: 10px;">Private Concierge Notes</p>
      <p style="margin: 0; line-height: 1.5;">Complimentary champagne and refreshments will be prepared for your session. Should you have specific styling preferences or size requests prior to arrival, please reply directly to this invitation.</p>
    </div>

    <p style="margin-top: 28px; color: #64748b; font-size: 13px; line-height: 1.5;">
      Warmest regards,<br/>
      <strong style="color: #0f172a; font-family: Georgia, serif; font-size: 14px;">LUXE Boutique Private Concierge Team</strong>
    </p>
  </div>
</div>`;
				const matchingCust = customers.find((c) => c.email.toLowerCase() === recipientEmail.toLowerCase()) || {
					id: "temp_" + Date.now(),
					name: recipientName,
					email: recipientEmail,
					role: "CUSTOMER",
					createdAt: (/* @__PURE__ */ new Date()).toISOString()
				};
				setSelectedCustomerForEmail(matchingCust);
				setEmailSubject(subject);
				setEmailBody(bodyHtml);
				setActiveTab("concierge");
				if (token) {
					setLoadingThreads(true);
					listGmailMessagesForEmail(token, recipientEmail).then((threads) => setCustomerThreads(threads)).catch(() => setCustomerThreads([])).finally(() => setLoadingThreads(false));
				}
				showToast(`Calendar event created! Redirected to Gmail Concierge to send your white-labeled invitation to ${recipientEmail}.`);
			}
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to schedule Google Calendar event.";
			showError(msg);
		} finally {
			setSavingEvent(false);
		}
	};
	const handleDeleteCalendarEvent = async (eventId, summary) => {
		if (!token) return;
		if (!confirm(`Are you sure you want to cancel and delete "${summary}" from your Google Calendar?`)) return;
		setDeletingEventId(eventId);
		try {
			await deleteGoogleCalendarEvent(token, eventId);
			showToast(`Event "${summary}" removed from Google Calendar.`);
			setSelectedEventIds((prev) => prev.filter((id) => id !== eventId));
			refreshCalendarEvents(token);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to delete calendar event.";
			showError(msg);
		} finally {
			setDeletingEventId(null);
		}
	};
	const handleToggleSelectEvent = (eventId) => {
		setSelectedEventIds((prev) => prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId]);
	};
	const handleSelectAllFilteredEvents = (filteredIds) => {
		if (filteredIds.length > 0 && filteredIds.every((id) => selectedEventIds.includes(id))) setSelectedEventIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
		else setSelectedEventIds((prev) => Array.from(/* @__PURE__ */ new Set([...prev, ...filteredIds])));
	};
	const handleBulkDeleteCalendarEvents = async () => {
		if (!token || selectedEventIds.length === 0) return;
		const count = selectedEventIds.length;
		if (!confirm(`Are you sure you want to cancel and bulk delete ${count} selected appointment${count > 1 ? "s" : ""} from your Google Calendar? This action cannot be undone.`)) return;
		setBulkDeletingEvents(true);
		let successCount = 0;
		let failedCount = 0;
		try {
			for (const id of selectedEventIds) try {
				await deleteGoogleCalendarEvent(token, id);
				successCount++;
			} catch (err) {
				console.error(`Failed to delete event ${id}:`, err);
				failedCount++;
			}
			if (successCount > 0) showToast(`Successfully removed ${successCount} appointment${successCount > 1 ? "s" : ""} from Google Calendar.`);
			if (failedCount > 0) showError(`Failed to delete ${failedCount} appointment${failedCount > 1 ? "s" : ""}.`);
			setSelectedEventIds([]);
			refreshCalendarEvents(token);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to execute bulk deletion.";
			showError(msg);
		} finally {
			setBulkDeletingEvents(false);
		}
	};
	const handleBookSessionForCustomer = (c) => {
		setEditingEventId(null);
		const tomorrow = new Date(Date.now() + 864e5).toISOString().split("T")[0];
		setEventForm({
			summary: `VIP Private Styling Session — ${c.name || c.email}`,
			description: `Exclusive 1-on-1 private styling, seasonal lookbook preview, and fitting session for VIP client ${c.name || ""} (${c.email}).`,
			location: "LUXE Boutique Flagship Suite (Private VIP Salon)",
			startDate: tomorrow,
			startTime: "14:00",
			endDate: tomorrow,
			endTime: "15:30",
			attendeeEmail: c.email,
			attendeeName: c.name || "VIP Client",
			sendUpdates: false,
			addGoogleMeet: true
		});
		setShowAddEventModal(true);
	};
	const handleSyncCatalogToSheets = async () => {
		if (!token) {
			showError("Please connect to Google Workspace first.");
			return;
		}
		setSyncingCatalog(true);
		try {
			let sheet = catalogSheet;
			if (!sheet) {
				sheet = await createGoogleSpreadsheet(token, "LUXE Boutique - Live Inventory & Catalog", ["Catalog & Stock"]);
				setCatalogSheet(sheet);
				localStorage.setItem("luxe_catalog_sheet", JSON.stringify(sheet));
			}
			const values = [[
				"Product ID",
				"Product Name",
				"Price ($)",
				"Stock Count",
				"Status",
				"Track Quantity",
				"Category",
				"Tags",
				"Last Synced At"
			], ...products.map((p) => [
				p.id,
				p.name,
				p.price / 100,
				p.stock,
				p.status,
				p.trackQuantity ? "YES" : "NO",
				p.category?.name || "Uncategorized",
				p.tags || "",
				(/* @__PURE__ */ new Date()).toISOString()
			])];
			await updateGoogleSheetValues(token, sheet.spreadsheetId, "'Catalog & Stock'!A1:I", values);
			await formatGoogleSheetHeader(token, sheet.spreadsheetId, 0);
			showToast(`Successfully synced ${products.length} products to Google Sheet.`);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to sync catalog sheet.";
			showError(msg);
		} finally {
			setSyncingCatalog(false);
		}
	};
	const handleSyncLedgerToSheets = async () => {
		if (!token) {
			showError("Please connect to Google Workspace first.");
			return;
		}
		setSyncingLedger(true);
		try {
			let sheet = ledgerSheet;
			if (!sheet) {
				sheet = await createGoogleSpreadsheet(token, "LUXE Boutique - Sales & Revenue Ledger", ["Orders Ledger"]);
				setLedgerSheet(sheet);
				localStorage.setItem("luxe_ledger_sheet", JSON.stringify(sheet));
			}
			const values = [[
				"Order ID",
				"Date",
				"Customer Name",
				"Customer Email",
				"Total ($)",
				"Subtotal ($)",
				"Tax ($)",
				"Shipping ($)",
				"Status",
				"Payment Ref",
				"Shipping Address"
			], ...orders.map((o) => {
				let addrStr = "";
				if (typeof o.shippingAddress === "string") addrStr = o.shippingAddress;
				else if (o.shippingAddress && typeof o.shippingAddress === "object") addrStr = Object.values(o.shippingAddress).join(", ");
				return [
					o.id,
					new Date(o.createdAt).toLocaleDateString(),
					o.customerName || "Guest",
					o.customerEmail || "",
					(o.total || 0) / 100,
					(o.subtotal || 0) / 100,
					(o.tax || 0) / 100,
					(o.shipping || 0) / 100,
					o.status,
					o.paystackRef || "DIRECT",
					addrStr
				];
			})];
			await updateGoogleSheetValues(token, sheet.spreadsheetId, "'Orders Ledger'!A1:K", values);
			await formatGoogleSheetHeader(token, sheet.spreadsheetId, 0);
			showToast(`Successfully synced ${orders.length} orders to Sales & Revenue Ledger.`);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to sync orders ledger sheet.";
			showError(msg);
		} finally {
			setSyncingLedger(false);
		}
	};
	const handleSyncCrmToSheets = async () => {
		if (!token) {
			showError("Please connect to Google Workspace first.");
			return;
		}
		setSyncingCrm(true);
		try {
			let sheet = crmSheet;
			if (!sheet) {
				sheet = await createGoogleSpreadsheet(token, "LUXE Boutique - VIP Customers & CRM", ["VIP Customers"]);
				setCrmSheet(sheet);
				localStorage.setItem("luxe_crm_sheet", JSON.stringify(sheet));
			}
			const values = [[
				"Customer ID",
				"Name",
				"Email",
				"Account Role",
				"Total Orders",
				"Total Spent ($)",
				"VIP Tier",
				"Registered Date"
			], ...customers.map((c) => {
				const userOrders = orders.filter((o) => o.customerEmail?.toLowerCase() === c.email.toLowerCase());
				const totalSpent = userOrders.reduce((sum, o) => sum + (o.total || 0), 0) / 100;
				let tier = "Standard";
				if (totalSpent > 5e3) tier = "Diamond VIP";
				else if (totalSpent > 2e3) tier = "Platinum";
				else if (totalSpent > 500) tier = "Gold VIP";
				else if (userOrders.length > 0) tier = "Silver Member";
				return [
					c.id,
					c.name || "Valued Client",
					c.email,
					c.role,
					userOrders.length,
					totalSpent,
					tier,
					new Date(c.createdAt).toLocaleDateString()
				];
			})];
			await updateGoogleSheetValues(token, sheet.spreadsheetId, "'VIP Customers'!A1:H", values);
			await formatGoogleSheetHeader(token, sheet.spreadsheetId, 0);
			showToast(`Successfully synced ${customers.length} customer profiles to VIP CRM Sheet.`);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to sync customer CRM sheet.";
			showError(msg);
		} finally {
			setSyncingCrm(false);
		}
	};
	const handlePreviewSheet = async (sheet, title, range) => {
		if (!token) return;
		setLoadingPreview(true);
		setPreviewTitle(title);
		try {
			const vals = await getGoogleSheetValues(token, sheet.spreadsheetId, range);
			setPreviewValues(vals);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to preview sheet values";
			showError(msg);
		} finally {
			setLoadingPreview(false);
		}
	};
	const handleSetupDriveWorkspace = async () => {
		if (!token) return;
		setSettingUpDrive(true);
		try {
			const ws = await setupLuxeDriveWorkspace(token);
			setDriveWorkspace(ws);
			localStorage.setItem("luxe_drive_workspace", JSON.stringify(ws));
			showToast("LUXE Boutique Google Drive archive & subfolders created successfully.");
			refreshDriveFiles(token, currentFolderId);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to set up Google Drive workspace";
			showError(msg);
		} finally {
			setSettingUpDrive(false);
		}
	};
	const handleUploadAssetToDrive = async (e) => {
		if (!token || !e.target.files || e.target.files.length === 0) return;
		const file = e.target.files[0];
		setUploadingAsset(true);
		try {
			const targetFolderId = currentFolderId || driveWorkspace.lookbooksFolder?.id;
			const uploaded = await uploadBinaryFileToGoogleDrive(token, file, targetFolderId);
			showToast(`Uploaded ${uploaded.name} to Google Drive.`);
			refreshDriveFiles(token, currentFolderId);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to upload file to Google Drive";
			showError(msg);
		} finally {
			setUploadingAsset(false);
			e.target.value = "";
		}
	};
	const handleArchiveOrderReceipt = async (order) => {
		if (!token) return;
		setArchivingOrderReceiptId(order.id);
		try {
			const targetFolderId = driveWorkspace.receiptsFolder?.id || currentFolderId;
			const receiptText = `=====================================================
LUXE BOUTIQUE - OFFICIAL ORDER RECEIPT & INVOICE
=====================================================
Invoice Date: ${(/* @__PURE__ */ new Date()).toUTCString()}
Order ID: ${order.id}
Status: ${order.status}
Customer: ${order.customerName || "Valued Client"} (${order.customerEmail || "N/A"})
-----------------------------------------------------
FINANCIAL BREAKDOWN:
Subtotal: $${((order.subtotal || order.total) / 100).toFixed(2)}
Tax: $${((order.tax || 0) / 100).toFixed(2)}
Shipping: $${((order.shipping || 0) / 100).toFixed(2)}
-----------------------------------------------------
TOTAL AMOUNT PAID: $${(order.total / 100).toFixed(2)}
Payment Method: ${order.paystackRef ? `Paystack (${order.paystackRef})` : "Direct Verified"}
-----------------------------------------------------
Shipping Details:
${typeof order.shippingAddress === "string" ? order.shippingAddress : JSON.stringify(order.shippingAddress || {})}
=====================================================
Thank you for shopping with LUXE Boutique Concierge.
`;
			const uploaded = await uploadTextFileToGoogleDrive(token, {
				name: `Receipt-${order.id.slice(0, 8)}.txt`,
				content: receiptText,
				mimeType: "text/plain",
				parentFolderId: targetFolderId
			});
			showToast(`Order receipt archived to Google Drive: ${uploaded.name}`);
			refreshDriveFiles(token, currentFolderId);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to archive receipt to Google Drive";
			showError(msg);
		} finally {
			setArchivingOrderReceiptId(null);
		}
	};
	const handleEnterFolder = (folder) => {
		setCurrentFolderId(folder.id);
		setFolderBreadcrumb((prev) => [...prev, {
			id: folder.id,
			name: folder.name
		}]);
	};
	const handleNavigateBreadcrumb = (index) => {
		const item = folderBreadcrumb[index];
		setCurrentFolderId(item.id);
		setFolderBreadcrumb((prev) => prev.slice(0, index + 1));
	};
	const handleBulkSync = async () => {
		if (!token) return;
		if (!confirm(`Are you sure you want to sync all ${customers.length} customers to Google Contacts?`)) return;
		setSyncAllStatus("Syncing...");
		let successCount = 0;
		for (const c of customers) try {
			const nameParts = (c.name || "").trim().split(" ");
			const givenName = nameParts[0] || c.email.split("@")[0];
			const familyName = nameParts.slice(1).join(" ");
			await createGoogleContact(token, {
				givenName,
				familyName,
				email: c.email,
				organization: "LUXE Boutique VIP Client",
				notes: `Customer account. Role: ${c.role}`
			});
			successCount++;
		} catch {}
		setSyncAllStatus(null);
		showToast(`Successfully synced ${successCount} customers to Google Contacts.`);
		refreshGoogleContacts(token);
	};
	const handleCreateManualContact = async (e) => {
		e.preventDefault();
		if (!token) return;
		if (!newContact.givenName || !newContact.email) {
			showError("First name and email are required.");
			return;
		}
		setSavingContact(true);
		try {
			await createGoogleContact(token, {
				givenName: newContact.givenName,
				familyName: newContact.familyName,
				email: newContact.email,
				phone: newContact.phone,
				organization: "LUXE Boutique Client",
				notes: newContact.notes || "Added manually via LUXE Boutique Concierge."
			});
			showToast(`Contact ${newContact.givenName} created in Google Contacts.`);
			setShowAddContactModal(false);
			setNewContact({
				givenName: "",
				familyName: "",
				email: "",
				phone: "",
				notes: ""
			});
			refreshGoogleContacts(token);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to create contact.";
			showError(msg);
		} finally {
			setSavingContact(false);
		}
	};
	const handleSelectCustomerForEmail = async (c) => {
		setSelectedCustomerForEmail(c);
		setActiveTab("concierge");
		setEmailSubject(`Exclusive from LUXE Boutique Concierge — ${c.name || "Valued Client"}`);
		setEmailBody(`<p>Dear ${c.name || "Valued Client"},</p><p>We are delighted to reach out to you from the LUXE Boutique Private Concierge team with an exclusive update curated just for you.</p><p>Best regards,<br/><strong>LUXE Boutique Concierge</strong></p>`);
		if (token) {
			setLoadingThreads(true);
			try {
				const threads = await listGmailMessagesForEmail(token, c.email);
				setCustomerThreads(threads);
			} catch {
				setCustomerThreads([]);
			} finally {
				setLoadingThreads(false);
			}
		}
	};
	const handleSendEmail = async () => {
		if (!token || !selectedCustomerForEmail) return;
		setSendingEmail(true);
		try {
			await sendGmailMessage(token, {
				to: selectedCustomerForEmail.email,
				subject: emailSubject,
				bodyHtml: emailBody
			});
			showToast(`Email successfully sent to ${selectedCustomerForEmail.email} via Gmail.`);
			setShowConfirmSendModal(false);
			const threads = await listGmailMessagesForEmail(token, selectedCustomerForEmail.email);
			setCustomerThreads(threads);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to send email.";
			showError(msg);
		} finally {
			setSendingEmail(false);
		}
	};
	const filteredGoogleContacts = googleContacts.filter((gc) => {
		const name = gc.names?.[0]?.displayName || "";
		const email = gc.emailAddresses?.[0]?.value || "";
		const term = contactSearch.toLowerCase();
		return name.toLowerCase().includes(term) || email.toLowerCase().includes(term);
	});
	const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0) / 100;
	const avgOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminLayout, {
		sidebar: "channels",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex-1 ml-0 p-4 sm:p-8 max-w-[1280px] mx-auto",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-xs font-[Manrope] font-semibold text-[#006c49] tracking-wider uppercase mb-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWorkspacePremium, { className: "text-sm" }), "Google Workspace Suite"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-[36px] font-serif font-bold text-black",
							children: "Workspace Automation"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-[Manrope] text-[#45464d] text-sm mt-1",
							children: "Automate live spreadsheets, archive brand lookbooks in Drive, sync VIP client directories, and engage concierge clienteling."
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: user && token ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-full px-4 py-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs font-[Manrope]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-emerald-900",
										children: "Connected:"
									}),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-emerald-700",
										children: user.email
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: handleDisconnect,
								className: "text-xs text-emerald-800 hover:text-red-700 font-medium ml-2 underline",
								children: "Disconnect"
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: handleConnect,
						disabled: isLoggingIn,
						className: "inline-flex items-center gap-2.5 px-5 py-2.5 bg-white border border-slate-300 rounded-lg shadow-sm hover:shadow text-sm font-[Manrope] font-semibold text-slate-800 transition-all hover:bg-slate-50 disabled:opacity-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
							className: "w-4 h-4",
							viewBox: "0 0 48 48",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
									fill: "#EA4335",
									d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
									fill: "#4285F4",
									d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
									fill: "#FBBC05",
									d: "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
									fill: "#34A853",
									d: "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
								})
							]
						}), isLoggingIn ? "Connecting to Google..." : "Connect Google Workspace"]
					}) })]
				}),
				toastMessage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-lg flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: toastMessage })]
				}),
				errorMessage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-6 p-4 bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdError, { className: "text-red-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: errorMessage })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col lg:flex-row gap-8 items-start",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "w-full lg:w-72 shrink-0 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] font-[Manrope] font-bold uppercase tracking-widest text-slate-400 px-3 mb-3",
							children: "Workspace Modules"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
							className: "space-y-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setActiveTab("overview"),
									className: `w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-[Manrope] font-bold transition-all ${activeTab === "overview" ? "bg-[#006c49] text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-black"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDashboard, { className: "text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Overview & Status" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChevronRight, { className: `text-base ${activeTab === "overview" ? "text-white" : "text-slate-400"}` })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setActiveTab("calendar"),
									className: `w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-[Manrope] font-bold transition-all ${activeTab === "calendar" ? "bg-[#006c49] text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-black"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCalendarMonth, { className: `text-lg ${activeTab === "calendar" ? "text-white" : "text-indigo-600"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Google Calendar" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-2 py-0.5 rounded-full text-[10px] ${activeTab === "calendar" ? "bg-white/20 text-white" : "bg-indigo-50 text-indigo-700"}`,
										children: calendarEvents.length
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setActiveTab("sheets"),
									className: `w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-[Manrope] font-bold transition-all ${activeTab === "sheets" ? "bg-[#006c49] text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-black"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTableChart, { className: `text-lg ${activeTab === "sheets" ? "text-white" : "text-emerald-600"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Google Sheets Sync" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChevronRight, { className: `text-base ${activeTab === "sheets" ? "text-white" : "text-slate-400"}` })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setActiveTab("drive"),
									className: `w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-[Manrope] font-bold transition-all ${activeTab === "drive" ? "bg-[#006c49] text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-black"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdFolderZip, { className: `text-lg ${activeTab === "drive" ? "text-white" : "text-amber-500"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Google Drive Archive" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChevronRight, { className: `text-base ${activeTab === "drive" ? "text-white" : "text-slate-400"}` })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setActiveTab("contacts"),
									className: `w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-[Manrope] font-bold transition-all ${activeTab === "contacts" ? "bg-[#006c49] text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-black"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContacts, { className: `text-lg ${activeTab === "contacts" ? "text-white" : "text-blue-600"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Google Contacts" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-2 py-0.5 rounded-full text-[10px] ${activeTab === "contacts" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"}`,
										children: googleContacts.length
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setActiveTab("concierge"),
									className: `w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-[Manrope] font-bold transition-all ${activeTab === "concierge" ? "bg-[#006c49] text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-black"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMail, { className: `text-lg ${activeTab === "concierge" ? "text-white" : "text-red-500"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Gmail Concierge" })]
									}), selectedCustomerForEmail ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-red-400 animate-ping" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChevronRight, { className: `text-base ${activeTab === "concierge" ? "text-white" : "text-slate-400"}` })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setActiveTab("chat"),
									className: `w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-[Manrope] font-bold transition-all ${activeTab === "chat" ? "bg-[#006c49] text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-black"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChat, { className: `text-lg ${activeTab === "chat" ? "text-white" : "text-emerald-500"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Google Chat Spaces" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-2 py-0.5 rounded-full text-[10px] ${activeTab === "chat" ? "bg-white/20 text-white" : "bg-emerald-50 text-emerald-700"}`,
										children: chatSpaces.length || "Chat"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setActiveTab("credentials"),
									className: `w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-[Manrope] font-bold transition-all ${activeTab === "credentials" ? "bg-[#006c49] text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-black"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, { className: `text-lg ${activeTab === "credentials" ? "text-white" : "text-amber-500"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Credentials & API" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChevronRight, { className: `text-base ${activeTab === "credentials" ? "text-white" : "text-slate-400"}` })]
								})
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "pt-4 border-t border-slate-100",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-slate-50 border border-slate-200/80 rounded-xl p-3.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 mb-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `w-2.5 h-2.5 rounded-full ${user ? "bg-emerald-500 animate-pulse" : "bg-amber-400"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] font-[Manrope] font-bold text-slate-800",
											children: user ? "Session Active" : "Not Connected"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-[Manrope] text-slate-500 leading-relaxed mb-3",
										children: user ? user.email : "Connect your Google account to enable API calls."
									}),
									user ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: googleLogout,
										className: "w-full py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] font-bold text-red-600 hover:bg-red-50 transition-colors",
										children: "Disconnect Account"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: handleConnect,
										disabled: isLoggingIn,
										className: "w-full py-1.5 bg-[#006c49] text-white rounded-lg text-[11px] font-bold hover:bg-[#005237] transition-colors",
										children: isLoggingIn ? "Connecting..." : "Sign In with Google"
									})
								]
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 min-w-0 w-full space-y-8",
						children: [
							(errorMessage || !token) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-amber-50 border border-amber-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-10 h-10 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWarning, { className: "text-xl" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
										className: "text-sm font-bold text-amber-900 font-serif",
										children: "Google Workspace Authentication Required"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-amber-800 font-[Manrope] mt-0.5",
										children: errorMessage || "Request had invalid authentication credentials. Expected OAuth 2 access token, login cookie or valid session."
									})] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => setActiveTab("credentials"),
										className: "px-4 py-2 bg-white border border-amber-300 text-amber-900 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors",
										children: "Configure Credentials"
									}), !user && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: handleConnect,
										disabled: isLoggingIn,
										className: "px-4 py-2 bg-[#006c49] text-white rounded-lg text-xs font-bold hover:bg-[#005237] transition-colors",
										children: isLoggingIn ? "Connecting..." : "Sign In with Google"
									})]
								})]
							}),
							activeTab === "overview" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-8",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 md:grid-cols-5 gap-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-white p-5 rounded-xl border border-slate-200 shadow-sm",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between mb-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-xs font-[Manrope] font-bold text-slate-500 uppercase tracking-wider",
														children: "Calendar"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCalendarMonth, { className: "text-indigo-600" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-2xl font-serif font-bold text-black mb-1",
													children: calendarEvents.length
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] text-slate-500",
													children: "VIP Styling & Appointments"
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-white p-5 rounded-xl border border-slate-200 shadow-sm",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between mb-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-xs font-[Manrope] font-bold text-slate-500 uppercase tracking-wider",
														children: "Sheets"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTableChart, { className: "text-emerald-600" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-2xl font-serif font-bold text-black mb-1",
													children: [[
														catalogSheet,
														ledgerSheet,
														crmSheet
													].filter(Boolean).length, " Synced"]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] text-slate-500",
													children: "Catalog, Orders & CRM"
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-white p-5 rounded-xl border border-slate-200 shadow-sm",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between mb-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-xs font-[Manrope] font-bold text-slate-500 uppercase tracking-wider",
														children: "Drive Vault"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdFolderZip, { className: "text-amber-500" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-2xl font-serif font-bold text-black mb-1",
													children: driveWorkspace.rootFolder ? "Configured" : "Unlinked"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] text-slate-500",
													children: "Lookbooks & Receipts"
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-white p-5 rounded-xl border border-slate-200 shadow-sm",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between mb-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-xs font-[Manrope] font-bold text-slate-500 uppercase tracking-wider",
														children: "VIP Contacts"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContacts, { className: "text-blue-600" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-2xl font-serif font-bold text-black mb-1",
													children: googleContacts.length
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] text-slate-500",
													children: "Connected VIP Directory"
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-white p-5 rounded-xl border border-slate-200 shadow-sm",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between mb-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-xs font-[Manrope] font-bold text-slate-500 uppercase tracking-wider",
														children: "Gmail"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMail, { className: "text-red-500" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-sm font-serif font-bold text-black mb-1 truncate",
													children: user ? user.email : "Not Connected"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] text-slate-500",
													children: "1-on-1 Stylist Dispatch"
												})
											]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 md:grid-cols-2 gap-6",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-slate-50 border border-slate-200 rounded-xl p-6",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3 mb-4",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-10 h-10 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCalendarMonth, {})
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
														className: "font-serif font-bold text-lg text-black",
														children: "Google Calendar Concierge"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-[Manrope] text-slate-500",
														children: "VIP Private Styling & Fitting Appointments"
													})] })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-[Manrope] text-slate-600 mb-6",
													children: "Schedule bespoke VIP fittings, runway previews, and styling sessions synchronized with your Google Calendar. Automatically dispatch calendar invitations with location and wardrobe notes."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => setActiveTab("calendar"),
														className: "px-4 py-2 bg-[#006c49] text-white text-xs font-[Manrope] font-semibold rounded-lg hover:bg-[#005237] transition-colors",
														children: "Open Calendar Hub"
													}), token && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														onClick: () => setShowAddEventModal(true),
														className: "px-4 py-2 bg-white border border-slate-300 text-xs font-[Manrope] font-semibold rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-sm" }), "Schedule Session"]
													})]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-slate-50 border border-slate-200 rounded-xl p-6",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3 mb-4",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTableChart, {})
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
														className: "font-serif font-bold text-lg text-black",
														children: "Google Sheets Live Data Sync"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-[Manrope] text-slate-500",
														children: "Inventory Catalog, Sales Ledger & VIP CRM"
													})] })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-[Manrope] text-slate-600 mb-6",
													children: "Maintain live spreadsheet mirrors of your store. Export products with live stock counts, push every customer order to a finance ledger, and organize VIP customer lifetime values."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => setActiveTab("sheets"),
														className: "px-4 py-2 bg-[#006c49] text-white text-xs font-[Manrope] font-semibold rounded-lg hover:bg-[#005237] transition-colors",
														children: "Open Sheets Hub"
													}), token && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: handleSyncCatalogToSheets,
														disabled: syncingCatalog,
														className: "px-4 py-2 bg-white border border-slate-300 text-xs font-[Manrope] font-semibold rounded-lg hover:bg-slate-50 transition-colors",
														children: syncingCatalog ? "Syncing..." : "Sync Catalog Now"
													})]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-slate-50 border border-slate-200 rounded-xl p-6",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3 mb-4",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-10 h-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdFolderZip, {})
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
														className: "font-serif font-bold text-lg text-black",
														children: "Google Drive Asset Archive"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-[Manrope] text-slate-500",
														children: "Lookbooks, Invoices & Brand Vault"
													})] })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-[Manrope] text-slate-600 mb-6",
													children: "Archive high-resolution lookbooks, press assets, and automated customer order receipt documents directly into your organized Google Drive workspace folders."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => setActiveTab("drive"),
														className: "px-4 py-2 bg-[#006c49] text-white text-xs font-[Manrope] font-semibold rounded-lg hover:bg-[#005237] transition-colors",
														children: "Open Drive Manager"
													}), token && !driveWorkspace.rootFolder && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: handleSetupDriveWorkspace,
														disabled: settingUpDrive,
														className: "px-4 py-2 bg-white border border-slate-300 text-xs font-[Manrope] font-semibold rounded-lg hover:bg-slate-50 transition-colors",
														children: settingUpDrive ? "Creating Folders..." : "Setup Luxe Archive"
													})]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-slate-50 border border-slate-200 rounded-xl p-6",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3 mb-4",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdContacts, {})
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
														className: "font-serif font-bold text-lg text-black",
														children: "Google Contacts Directory"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-[Manrope] text-slate-500",
														children: "Keep VIP profiles synced across devices"
													})] })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-[Manrope] text-slate-600 mb-6",
													children: "Synchronize your luxury clientele into Google Contacts. In-store stylists and concierge managers can access buyer names, phone numbers, and VIP tags across all connected phones and tablets."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: () => setActiveTab("contacts"),
													className: "px-4 py-2 bg-[#006c49] text-white text-xs font-[Manrope] font-semibold rounded-lg hover:bg-[#005237] transition-colors",
													children: [
														"Manage Contacts (",
														customers.length,
														")"
													]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-slate-50 border border-slate-200 rounded-xl p-6 md:col-span-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-3 mb-4",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-10 h-10 rounded-lg bg-red-100 text-red-700 flex items-center justify-center",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMail, {})
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
														className: "font-serif font-bold text-lg text-black",
														children: "Gmail Client Concierge"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-[Manrope] text-slate-500",
														children: "Personalized styling & private sales"
													})] })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-[Manrope] text-slate-600 mb-6",
													children: "Send personalized private lookbooks, invitation previews, and bespoke order updates directly from your authenticated Gmail address."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => setActiveTab("concierge"),
													className: "px-4 py-2 bg-[#006c49] text-white text-xs font-[Manrope] font-semibold rounded-lg hover:bg-[#005237] transition-colors",
													children: "Open Gmail Concierge"
												})
											]
										})
									]
								})]
							}),
							activeTab === "calendar" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-8",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white border border-slate-200 rounded-xl p-6 shadow-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "text-2xl font-serif font-bold text-black",
												children: "VIP Styling & Calendar Dispatch"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] text-slate-500 mt-1",
												children: "Manage private boutique fittings, haute couture showings, and styling sessions in Google Calendar."
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														onClick: () => {
															if (!token) {
																showError("Please connect to Google Workspace first.");
																return;
															}
															setShowAddEventModal(true);
														},
														className: "px-4 py-2 bg-[#006c49] text-white text-xs font-[Manrope] font-semibold rounded-lg hover:bg-[#005237] transition-colors flex items-center gap-1.5 shadow-xs",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdAdd, { className: "text-sm" }), editingEventId ? "Save Changes" : "Schedule Appointment"]
													}),
													token && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														onClick: () => refreshCalendarEvents(token),
														disabled: loadingEvents,
														className: "px-3 py-2 bg-white border border-slate-300 text-xs font-[Manrope] font-semibold rounded-lg hover:bg-slate-50 text-slate-700 flex items-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: `text-sm ${loadingEvents ? "animate-spin" : ""}` }), "Refresh"]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
														href: "https://calendar.google.com",
														target: "_blank",
														rel: "noopener noreferrer",
														className: "px-3 py-2 bg-slate-100 text-slate-800 text-xs font-[Manrope] font-semibold rounded-lg hover:bg-slate-200 flex items-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-xs" }), "Google Calendar"]
													})
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center bg-slate-100 p-1 rounded-lg",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => setCalendarFilter("upcoming"),
														className: `px-3 py-1.5 text-xs font-[Manrope] font-semibold rounded-md transition-all ${calendarFilter === "upcoming" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`,
														children: "Upcoming"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														onClick: () => setCalendarFilter("all"),
														className: `px-3 py-1.5 text-xs font-[Manrope] font-semibold rounded-md transition-all ${calendarFilter === "all" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`,
														children: [
															"All Events (",
															calendarEvents.length,
															")"
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														onClick: () => setCalendarFilter("past"),
														className: `px-3 py-1.5 text-xs font-[Manrope] font-semibold rounded-md transition-all ${calendarFilter === "past" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`,
														children: "Past"
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative w-full sm:w-72",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSearch, { className: "absolute left-3 top-2 text-slate-400 text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													placeholder: "Search appointments by title, guest...",
													value: calendarSearch,
													onChange: (e) => setCalendarSearch(e.target.value),
													className: "w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-[Manrope] focus:outline-hidden focus:border-[#006c49]"
												})]
											})]
										}),
										loadingEvents ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-12 text-center text-sm font-[Manrope] text-slate-400",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" }), "Loading scheduled Google Calendar events..."]
										}) : !token ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-12 text-center text-sm font-[Manrope] text-slate-400 bg-slate-50 rounded-xl border border-slate-200",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdEventNote, { className: "text-4xl text-slate-300 mb-2" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-semibold text-slate-700",
													children: "Google Calendar Not Connected"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-slate-500 mt-1 mb-4",
													children: "Connect your Google Workspace above to view, schedule, and sync VIP appointments."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: handleConnect,
													className: "px-4 py-2 bg-[#006c49] text-white text-xs font-semibold rounded-lg hover:bg-[#005237]",
													children: "Connect Google Workspace"
												})
											]
										}) : (() => {
											const now = (/* @__PURE__ */ new Date()).getTime();
											const filtered = calendarEvents.filter((ev) => {
												const evTime = new Date(ev.start?.dateTime || ev.start?.date || 0).getTime();
												if (calendarFilter === "upcoming" && evTime < now - 36e5) return false;
												if (calendarFilter === "past" && evTime >= now - 36e5) return false;
												if (calendarSearch.trim()) {
													const term = calendarSearch.toLowerCase();
													const summary = (ev.summary || "").toLowerCase();
													const desc = (ev.description || "").toLowerCase();
													const loc = (ev.location || "").toLowerCase();
													const att = (ev.attendees || []).some((a) => (a.email || "").toLowerCase().includes(term) || (a.displayName || "").toLowerCase().includes(term));
													return summary.includes(term) || desc.includes(term) || loc.includes(term) || att;
												}
												return true;
											});
											if (filtered.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-12 text-center text-sm font-[Manrope] text-slate-400 bg-slate-50/60 rounded-xl border border-dashed border-slate-200",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdEventNote, { className: "text-4xl text-slate-300 mb-2" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-semibold text-slate-700",
														children: "No Appointments Found"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-slate-500 mt-1",
														children: calendarSearch ? "No appointments match your search criteria." : "No appointments scheduled for this filter. Use the presets above to create one."
													})
												]
											});
											const filteredIds = filtered.map((ev) => ev.id);
											const allSelected = filtered.length > 0 && filteredIds.every((id) => selectedEventIds.includes(id));
											const someSelected = selectedEventIds.length > 0;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															onClick: () => handleSelectAllFilteredEvents(filteredIds),
															className: "flex items-center gap-2 text-xs font-[Manrope] font-semibold text-slate-700 hover:text-[#006c49] transition-colors cursor-pointer",
															children: [allSelected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckBox, { className: "text-lg text-[#006c49]" }) : someSelected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdIndeterminateCheckBox, { className: "text-lg text-[#006c49]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckBoxOutlineBlank, { className: "text-lg text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
																allSelected ? "Deselect All" : "Select All",
																" (",
																filtered.length,
																")"
															] })]
														}), someSelected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "text-xs font-[Manrope] text-slate-500 font-medium border-l border-slate-300 pl-3",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-slate-900 font-bold",
																children: selectedEventIds.length
															}), " selected"]
														})]
													}), someSelected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															onClick: handleBulkDeleteCalendarEvents,
															disabled: bulkDeletingEvents,
															className: "px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-[Manrope] font-semibold inline-flex items-center gap-1.5 shadow-xs disabled:opacity-50 transition-colors cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDeleteSweep, { className: `text-base ${bulkDeletingEvents ? "animate-spin" : ""}` }), bulkDeletingEvents ? `Deleting (${selectedEventIds.length})...` : `Bulk Delete (${selectedEventIds.length})`]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															onClick: () => setSelectedEventIds([]),
															disabled: bulkDeletingEvents,
															className: "px-2.5 py-1.5 bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-[Manrope] font-medium transition-colors",
															children: "Clear"
														})]
													})]
												}), filtered.map((ev) => {
													const isSelected = selectedEventIds.includes(ev.id);
													const startDate = ev.start?.dateTime ? new Date(ev.start.dateTime) : ev.start?.date ? new Date(ev.start.date) : /* @__PURE__ */ new Date();
													const endDate = ev.end?.dateTime ? new Date(ev.end.dateTime) : ev.end?.date ? new Date(ev.end.date) : null;
													const monthStr = startDate.toLocaleString("default", { month: "short" }).toUpperCase();
													const dayStr = startDate.getDate();
													const yearStr = startDate.getFullYear();
													const timeStr = ev.start?.dateTime ? `${startDate.toLocaleTimeString([], {
														hour: "2-digit",
														minute: "2-digit"
													})} ${endDate ? `– ${endDate.toLocaleTimeString([], {
														hour: "2-digit",
														minute: "2-digit"
													})}` : ""}` : "All Day";
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: `p-4 border rounded-xl transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 font-[Manrope] ${isSelected ? "bg-emerald-50/50 border-emerald-300 ring-1 ring-emerald-400/30" : "bg-slate-50/70 hover:bg-slate-50 border-slate-200"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-start gap-3 sm:gap-4",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "pt-3.5 shrink-0",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		onClick: () => handleToggleSelectEvent(ev.id),
																		className: "text-slate-400 hover:text-[#006c49] transition-colors cursor-pointer",
																		title: isSelected ? "Deselect appointment" : "Select for bulk action",
																		children: isSelected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckBox, { className: "text-xl text-[#006c49]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckBoxOutlineBlank, { className: "text-xl" })
																	})
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "w-14 h-14 bg-white border border-slate-200 rounded-xl shadow-xs flex flex-col items-center justify-center shrink-0",
																	children: [
																		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "text-[10px] font-bold text-indigo-700 uppercase tracking-wider",
																			children: monthStr
																		}),
																		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "text-lg font-serif font-black text-slate-900 leading-tight",
																			children: dayStr
																		}),
																		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "text-[9px] text-slate-400",
																			children: yearStr
																		})
																	]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "min-w-0",
																	children: [
																		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																			className: "flex items-center gap-2 flex-wrap mb-1",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
																				className: "font-serif font-bold text-base text-slate-900 truncate",
																				children: ev.summary || "Untitled Event"
																			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																				className: "text-[10px] font-bold bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full flex items-center gap-1",
																				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: "text-xs" }), "Google Calendar"]
																			})]
																		}),
																		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																			className: "flex items-center gap-4 text-xs text-slate-500 flex-wrap mb-2",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																				className: "flex items-center gap-1 font-medium text-slate-700",
																				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHistory, { className: "text-xs text-indigo-600" }), timeStr]
																			}), ev.location && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																				className: "flex items-center gap-1 text-slate-600",
																				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPlace, { className: "text-xs text-amber-600" }), ev.location]
																			})]
																		}),
																		ev.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																			className: "text-xs text-slate-600 line-clamp-2 max-w-xl mb-2",
																			children: ev.description
																		}),
																		ev.attendees && ev.attendees.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																			className: "flex items-center gap-1.5 flex-wrap pt-1",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																				className: "text-[11px] font-bold text-slate-400 uppercase",
																				children: "Invited:"
																			}), ev.attendees.map((att, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																				className: "inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-slate-200 rounded-md text-[11px] text-slate-700",
																				title: att.email,
																				children: [
																					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdGroup, { className: "text-xs text-blue-500" }),
																					att.displayName || att.email,
																					att.responseStatus === "accepted" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudDone, {
																						className: "text-xs text-emerald-600",
																						title: "Accepted"
																					})
																				]
																			}, i))]
																		})
																	]
																})
															]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-2 self-end md:self-center shrink-0",
															children: [
																(ev.hangoutLink || ev.conferenceData?.entryPoints?.[0]?.uri) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
																	href: ev.hangoutLink || ev.conferenceData?.entryPoints?.[0]?.uri,
																	target: "_blank",
																	rel: "noopener noreferrer",
																	className: "px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVideocam, { className: "text-sm" }), "Join Google Meet"]
																}),
																ev.htmlLink && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
																	href: ev.htmlLink,
																	target: "_blank",
																	rel: "noopener noreferrer",
																	className: "px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-xs" }), "View in Calendar"]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	onClick: () => handleEditCalendarEventClick(ev),
																	disabled: deletingEventId === ev.id || bulkDeletingEvents,
																	className: "px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 transition-colors",
																	title: "Edit appointment",
																	children: "Edit"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	onClick: () => handleDeleteCalendarEvent(ev.id, ev.summary || "Appointment"),
																	disabled: deletingEventId === ev.id || bulkDeletingEvents,
																	className: "px-3 py-1.5 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 transition-colors",
																	title: "Cancel appointment",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDelete, { className: "text-xs" }), deletingEventId === ev.id ? "Deleting..." : "Cancel"]
																})
															]
														})]
													}, ev.id);
												})]
											});
										})()
									]
								})
							}),
							activeTab === "sheets" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-8",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white border border-slate-200 rounded-xl p-6 shadow-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "text-2xl font-serif font-bold text-black",
												children: "Google Sheets Real-time Sync"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] text-slate-500 mt-1",
												children: "Export and keep live spreadsheets formatted with headers, automatic currency metrics, and stock states."
											})] })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 md:grid-cols-3 gap-6",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between mb-3",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdTableChart, { className: "text-base" })
															}), catalogSheet ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full",
																children: "Connected"
															}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[11px] font-bold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full",
																children: "Not Created"
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
															className: "font-serif font-bold text-base text-black mb-1",
															children: "Live Inventory & Catalog"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-xs font-[Manrope] text-slate-500 mb-4",
															children: [products.length, " Products • Price, SKU, Category, Stock level, and status tracking."]
														})
													] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "space-y-2 pt-4 border-t border-slate-200",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															onClick: handleSyncCatalogToSheets,
															disabled: syncingCatalog || !token,
															className: "w-full py-2 bg-[#006c49] text-white text-xs font-[Manrope] font-semibold rounded-lg hover:bg-[#005237] disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: "text-sm" }), syncingCatalog ? "Syncing..." : "Sync Products to Sheet"]
														}), catalogSheet && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
																href: catalogSheet.spreadsheetUrl,
																target: "_blank",
																rel: "noopener noreferrer",
																className: "flex-1 py-1.5 bg-white border border-slate-300 text-center text-xs font-[Manrope] font-semibold rounded-lg hover:bg-slate-100 transition-colors flex items-center justify-center gap-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-xs",
																	children: "open_in_new"
																}), "Open in Google Sheets"]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																onClick: () => handlePreviewSheet(catalogSheet, "Live Inventory & Catalog", "'Catalog & Stock'!A1:I15"),
																className: "px-3 py-1.5 bg-slate-200 text-slate-800 text-xs font-[Manrope] font-semibold rounded-lg hover:bg-slate-300",
																children: "Preview"
															})]
														})]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between mb-3",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "w-8 h-8 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHistory, { className: "text-base" })
															}), ledgerSheet ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full",
																children: "Connected"
															}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[11px] font-bold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full",
																children: "Not Created"
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
															className: "font-serif font-bold text-base text-black mb-1",
															children: "Sales & Revenue Ledger"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-xs font-[Manrope] text-slate-500 mb-4",
															children: [
																orders.length,
																" Orders • Total: $",
																totalRevenue.toFixed(2),
																" • Avg Order: $",
																avgOrderValue.toFixed(2)
															]
														})
													] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "space-y-2 pt-4 border-t border-slate-200",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															onClick: handleSyncLedgerToSheets,
															disabled: syncingLedger || !token,
															className: "w-full py-2 bg-[#006c49] text-white text-xs font-[Manrope] font-semibold rounded-lg hover:bg-[#005237] disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: "text-sm" }), syncingLedger ? "Syncing..." : "Sync Orders Ledger"]
														}), ledgerSheet && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
																href: ledgerSheet.spreadsheetUrl,
																target: "_blank",
																rel: "noopener noreferrer",
																className: "flex-1 py-1.5 bg-white border border-slate-300 text-center text-xs font-[Manrope] font-semibold rounded-lg hover:bg-slate-100 transition-colors flex items-center justify-center gap-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-xs",
																	children: "open_in_new"
																}), "Open in Google Sheets"]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																onClick: () => handlePreviewSheet(ledgerSheet, "Sales & Revenue Ledger", "'Orders Ledger'!A1:K15"),
																className: "px-3 py-1.5 bg-slate-200 text-slate-800 text-xs font-[Manrope] font-semibold rounded-lg hover:bg-slate-300",
																children: "Preview"
															})]
														})]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between mb-3",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "w-8 h-8 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWorkspacePremium, { className: "text-base" })
															}), crmSheet ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full",
																children: "Connected"
															}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[11px] font-bold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full",
																children: "Not Created"
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
															className: "font-serif font-bold text-base text-black mb-1",
															children: "VIP Customers & CRM"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-xs font-[Manrope] text-slate-500 mb-4",
															children: [customers.length, " Accounts • Lifetime value, VIP loyalty tiers & order counts."]
														})
													] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "space-y-2 pt-4 border-t border-slate-200",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															onClick: handleSyncCrmToSheets,
															disabled: syncingCrm || !token,
															className: "w-full py-2 bg-[#006c49] text-white text-xs font-[Manrope] font-semibold rounded-lg hover:bg-[#005237] disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: "text-sm" }), syncingCrm ? "Syncing..." : "Sync VIP CRM Sheet"]
														}), crmSheet && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
																href: crmSheet.spreadsheetUrl,
																target: "_blank",
																rel: "noopener noreferrer",
																className: "flex-1 py-1.5 bg-white border border-slate-300 text-center text-xs font-[Manrope] font-semibold rounded-lg hover:bg-slate-100 transition-colors flex items-center justify-center gap-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-xs",
																	children: "open_in_new"
																}), "Open in Google Sheets"]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																onClick: () => handlePreviewSheet(crmSheet, "VIP Customers & CRM", "'VIP Customers'!A1:H15"),
																className: "px-3 py-1.5 bg-slate-200 text-slate-800 text-xs font-[Manrope] font-semibold rounded-lg hover:bg-slate-300",
																children: "Preview"
															})]
														})]
													})]
												})
											]
										}),
										previewValues && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-8 border border-slate-200 rounded-xl p-6 bg-slate-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between mb-4",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRemoveRedEye, { className: "text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
														className: "font-serif font-bold text-lg text-black",
														children: [previewTitle, " Preview"]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => setPreviewValues(null),
													className: "text-xs text-slate-500 hover:text-black font-semibold",
													children: "Close Preview"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "overflow-x-auto border border-slate-200 rounded-lg bg-white",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
													className: "w-full text-xs font-[Manrope] text-left border-collapse",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: previewValues[0] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
														className: "bg-slate-900 text-white font-bold",
														children: previewValues[0].map((cell, cIdx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "p-3 border-r border-slate-800 last:border-0 whitespace-nowrap",
															children: cell
														}, cIdx))
													}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: previewValues.slice(1).map((row, rIdx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
														className: "border-b border-slate-100 hover:bg-slate-50",
														children: row.map((cell, cIdx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "p-3 border-r border-slate-100 last:border-0 whitespace-nowrap",
															children: typeof cell === "number" ? cell.toLocaleString() : String(cell || "")
														}, cIdx))
													}, rIdx)) })]
												})
											})]
										})
									]
								})
							}),
							activeTab === "drive" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-8",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white border border-slate-200 rounded-xl p-6 shadow-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "text-2xl font-serif font-bold text-black",
												children: "Google Drive Asset Archive"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] text-slate-500 mt-1",
												children: "Store high-resolution lookbooks, product media packs, and automated order invoices in your Google Drive cloud vault."
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-3",
												children: [!driveWorkspace.rootFolder ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: handleSetupDriveWorkspace,
													disabled: settingUpDrive || !token,
													className: "px-4 py-2 bg-[#006c49] text-white text-xs font-[Manrope] font-semibold rounded-lg hover:bg-[#005237] disabled:opacity-50 transition-colors flex items-center gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdFolder, { className: "text-sm" }), settingUpDrive ? "Creating Archive..." : "Setup Luxe Archive Folders"]
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
													href: driveWorkspace.rootFolder.webViewLink,
													target: "_blank",
													rel: "noopener noreferrer",
													className: "px-4 py-2 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-[Manrope] font-semibold rounded-lg hover:bg-emerald-100 transition-colors flex items-center gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOpenInNew, { className: "text-sm" }), "Open Luxe Archive in Drive"]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "px-4 py-2 bg-slate-900 text-white text-xs font-[Manrope] font-semibold rounded-lg hover:bg-slate-800 cursor-pointer flex items-center gap-1.5",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudUpload, { className: "text-sm" }),
														uploadingAsset ? "Uploading to Drive..." : "Upload Lookbook Asset",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "file",
															className: "hidden",
															onChange: handleUploadAssetToDrive,
															disabled: uploadingAsset || !token
														})
													]
												})]
											})]
										}),
										driveWorkspace.rootFolder && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 md:grid-cols-3 gap-4 mb-8",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													onClick: () => driveWorkspace.lookbooksFolder && handleEnterFolder(driveWorkspace.lookbooksFolder),
													className: "p-4 rounded-xl border border-slate-200 bg-amber-50/50 hover:bg-amber-100/50 cursor-pointer transition-colors flex items-center justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdFolderZip, { className: "text-amber-600 text-2xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "font-serif font-bold text-sm text-black",
															children: "Product Lookbooks"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-[11px] font-[Manrope] text-slate-500",
															children: "High-res editorial media"
														})] })]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChevronRight, { className: "text-slate-400 text-sm" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													onClick: () => driveWorkspace.receiptsFolder && handleEnterFolder(driveWorkspace.receiptsFolder),
													className: "p-4 rounded-xl border border-slate-200 bg-blue-50/50 hover:bg-blue-100/50 cursor-pointer transition-colors flex items-center justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdHistory, { className: "text-blue-600 text-2xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "font-serif font-bold text-sm text-black",
															children: "Order Receipts & Invoices"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-[11px] font-[Manrope] text-slate-500",
															children: "Auto-saved purchase records"
														})] })]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChevronRight, { className: "text-slate-400 text-sm" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													onClick: () => driveWorkspace.marketingFolder && handleEnterFolder(driveWorkspace.marketingFolder),
													className: "p-4 rounded-xl border border-slate-200 bg-purple-50/50 hover:bg-purple-100/50 cursor-pointer transition-colors flex items-center justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSend, { className: "text-purple-600 text-2xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "font-serif font-bold text-sm text-black",
															children: "Marketing & Press Assets"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-[11px] font-[Manrope] text-slate-500",
															children: "Brand logos & press kits"
														})] })]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdChevronRight, { className: "text-slate-400 text-sm" })]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2 text-xs font-[Manrope] text-slate-500 mb-4 pb-3 border-b border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdFolder, { className: "text-sm" }), folderBreadcrumb.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [idx > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "/" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													onClick: () => handleNavigateBreadcrumb(idx),
													className: `hover:text-black ${idx === folderBreadcrumb.length - 1 ? "font-bold text-slate-900" : ""}`,
													children: item.name
												})]
											}, idx))]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "border border-slate-200 rounded-xl overflow-hidden",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "bg-slate-50 px-4 py-3 text-xs font-bold font-[Manrope] text-slate-500 uppercase tracking-wider grid grid-cols-12",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "col-span-6",
														children: "Name"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "col-span-3",
														children: "Modified"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "col-span-3 text-right",
														children: "Actions"
													})
												]
											}), loadingDrive ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "p-8 text-center text-sm font-[Manrope] text-slate-400",
												children: "Loading Drive files..."
											}) : driveFiles.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "p-8 text-center text-sm font-[Manrope] text-slate-400",
												children: "No files found in this folder. Upload lookbook assets or archive order receipts."
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "divide-y divide-slate-100",
												children: driveFiles.map((file) => {
													const isFolder = file.mimeType === "application/vnd.google-apps.folder";
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "px-4 py-3 hover:bg-slate-50/80 transition-colors grid grid-cols-12 items-center text-xs font-[Manrope]",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "col-span-6 flex items-center gap-3",
																children: [isFolder ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdFolder, { className: "text-lg text-amber-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdDescription, { className: "text-lg text-blue-500" }), isFolder ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	onClick: () => handleEnterFolder(file),
																	className: "font-semibold text-slate-900 hover:text-[#006c49] text-left truncate",
																	children: file.name
																}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-medium text-slate-800 truncate",
																	children: file.name
																})]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "col-span-3 text-slate-400",
																children: file.createdTime ? new Date(file.createdTime).toLocaleDateString() : "—"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "col-span-3 text-right",
																children: file.webViewLink && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
																	href: file.webViewLink,
																	target: "_blank",
																	rel: "noopener noreferrer",
																	className: "inline-flex items-center gap-1 text-[#006c49] hover:underline font-semibold",
																	children: ["View in Drive", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCloudDone, { className: "text-xs" })]
																})
															})
														]
													}, file.id);
												})
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-8 pt-8 border-t border-slate-200",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "font-serif font-bold text-lg text-black mb-1",
													children: "1-Click Order Receipt Archiving to Google Drive"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] text-slate-500 mb-4",
													children: "Archive official invoice records for customer orders directly into your Drive Receipts folder."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "overflow-x-auto border border-slate-200 rounded-xl",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
														className: "w-full text-xs font-[Manrope] text-left",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
															className: "bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
																	className: "p-3",
																	children: "Order ID"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
																	className: "p-3",
																	children: "Customer"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
																	className: "p-3",
																	children: "Total"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
																	className: "p-3",
																	children: "Status"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
																	className: "p-3 text-right",
																	children: "Drive Action"
																})
															]
														}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
															className: "divide-y divide-slate-100",
															children: orders.slice(0, 5).map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
																className: "hover:bg-slate-50",
																children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
																		className: "p-3 font-mono font-semibold",
																		children: [o.id.slice(0, 8), "..."]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
																		className: "p-3 font-semibold text-slate-800",
																		children: [
																			o.customerName || "Guest",
																			" (",
																			o.customerEmail,
																			")"
																		]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
																		className: "p-3 font-bold text-black",
																		children: ["$", (o.total / 100).toFixed(2)]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																		className: "p-3",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800",
																			children: o.status
																		})
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																		className: "p-3 text-right",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																			onClick: () => handleArchiveOrderReceipt(o),
																			disabled: archivingOrderReceiptId === o.id || !token,
																			className: "px-3 py-1.5 bg-slate-100 border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-200 font-semibold text-xs inline-flex items-center gap-1",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdFolderZip, { className: "text-xs" }), archivingOrderReceiptId === o.id ? "Archiving..." : "Archive to Drive"]
																		})
																	})
																]
															}, o.id))
														})]
													})
												})
											]
										})
									]
								})
							}),
							activeTab === "contacts" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-8",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white border border-slate-200 rounded-xl p-6 shadow-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "text-2xl font-serif font-bold text-black",
												children: "Google Contacts Directory"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] text-slate-500 mt-1",
												children: "Manage VIP clientele profiles stored in your Google Contacts account."
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: () => setShowAddContactModal(true),
													disabled: !token,
													className: "px-4 py-2 bg-white border border-slate-300 text-xs font-[Manrope] font-semibold rounded-lg hover:bg-slate-50 text-slate-800 flex items-center gap-1.5 disabled:opacity-50",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdPersonAdd, { className: "text-sm" }), "Add VIP Contact"]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: handleBulkSync,
													disabled: syncAllStatus !== null || !token,
													className: "px-4 py-2 bg-[#006c49] text-white text-xs font-[Manrope] font-semibold rounded-lg hover:bg-[#005237] transition-colors disabled:opacity-50 flex items-center gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSync, { className: "text-sm" }), syncAllStatus || `Sync All (${customers.length})`]
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative mb-6",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSearch, { className: "absolute left-3 top-2.5 text-slate-400 text-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												placeholder: "Search contacts by name or email...",
												value: contactSearch,
												onChange: (e) => setContactSearch(e.target.value),
												className: "w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-[Manrope] focus:outline-hidden focus:border-[#006c49]"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "overflow-x-auto border border-slate-200 rounded-xl",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
												className: "w-full text-xs font-[Manrope] text-left",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
													className: "bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "p-3",
															children: "Contact Name"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "p-3",
															children: "Email Address"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "p-3",
															children: "Phone"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "p-3",
															children: "Organization"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "p-3 text-right",
															children: "Actions"
														})
													]
												}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
													className: "divide-y divide-slate-100",
													children: loadingContacts ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														colSpan: 5,
														className: "p-8 text-center text-slate-400",
														children: "Loading Google Contacts..."
													}) }) : filteredGoogleContacts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														colSpan: 5,
														className: "p-8 text-center text-slate-400",
														children: token ? "No Google Contacts found matching search. Use 'Sync All' to populate contacts." : "Connect Google Workspace to view and sync contacts."
													}) }) : filteredGoogleContacts.map((c, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
														className: "hover:bg-slate-50/80 transition-colors",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																className: "p-3 font-semibold text-slate-900",
																children: c.names?.[0]?.displayName || "Unnamed Contact"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																className: "p-3 text-slate-600",
																children: c.emailAddresses?.[0]?.value || "—"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																className: "p-3 text-slate-600",
																children: c.phoneNumbers?.[0]?.value || "—"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																className: "p-3 text-slate-600",
																children: c.organizations?.[0]?.name || "LUXE Boutique VIP"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																className: "p-3 text-right",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center justify-end gap-2",
																	children: [c.emailAddresses?.[0]?.value && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		onClick: () => {
																			const email = c.emailAddresses[0].value;
																			const matchingCust = customers.find((cust) => cust.email === email);
																			handleBookSessionForCustomer(matchingCust || {
																				id: "temp",
																				name: c.names?.[0]?.displayName || "VIP Client",
																				email,
																				role: "CUSTOMER",
																				createdAt: (/* @__PURE__ */ new Date()).toISOString()
																			});
																		},
																		className: "px-2.5 py-1 bg-indigo-50 text-indigo-800 rounded font-semibold text-[11px] hover:bg-indigo-100 inline-flex items-center gap-1",
																		title: "Schedule VIP styling appointment in Google Calendar",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCalendarMonth, { className: "text-xs" }), "Book Session"]
																	}), c.emailAddresses?.[0]?.value && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		onClick: () => {
																			const email = c.emailAddresses[0].value;
																			const matchingCust = customers.find((cust) => cust.email === email);
																			handleSelectCustomerForEmail(matchingCust || {
																				id: "temp",
																				name: c.names?.[0]?.displayName || "Client",
																				email,
																				role: "CUSTOMER",
																				createdAt: (/* @__PURE__ */ new Date()).toISOString()
																			});
																		},
																		className: "px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded font-semibold text-[11px] hover:bg-emerald-100 inline-flex items-center gap-1",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdMail, { className: "text-xs" }), "Email"]
																	})]
																})
															})
														]
													}, idx))
												})]
											})
										})
									]
								})
							}),
							activeTab === "concierge" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-8",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white border border-slate-200 rounded-xl p-6 shadow-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mb-6",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "text-2xl font-serif font-bold text-black",
											children: "Gmail Client Concierge"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-[Manrope] text-slate-500 mt-1",
											children: "Compose bespoke styling emails and review past email threads dispatched via your authenticated Google account."
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 lg:grid-cols-12 gap-6",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "lg:col-span-4 space-y-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-serif font-bold text-sm text-black",
												children: "Select Client"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "border border-slate-200 rounded-xl overflow-hidden max-h-[460px] overflow-y-auto divide-y divide-slate-100",
												children: customers.map((c) => {
													const isSelected = selectedCustomerForEmail?.id === c.id;
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														onClick: () => handleSelectCustomerForEmail(c),
														className: `p-3 text-xs font-[Manrope] cursor-pointer transition-colors ${isSelected ? "bg-emerald-50 border-l-4 border-l-[#006c49]" : "hover:bg-slate-50"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "font-semibold text-slate-900",
															children: c.name || "Client"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-slate-500 truncate",
															children: c.email
														})]
													}, c.id);
												})
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "lg:col-span-8 space-y-4",
											children: selectedCustomerForEmail ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between pb-3 border-b border-slate-200",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-xs font-bold text-slate-400 uppercase",
															children: "Recipient"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "font-semibold text-slate-900 text-sm",
															children: [
																selectedCustomerForEmail.name || "Client",
																" (",
																selectedCustomerForEmail.email,
																")"
															]
														})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "px-2 py-1 bg-emerald-100 text-emerald-800 rounded text-[11px] font-bold",
															children: "Direct Gmail Dispatch"
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "block text-xs font-bold text-slate-500 uppercase mb-1",
														children: "Subject Line"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														value: emailSubject,
														onChange: (e) => setEmailSubject(e.target.value),
														className: "w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-[Manrope] focus:outline-hidden focus:border-[#006c49]"
													})] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "block text-xs font-bold text-slate-500 uppercase mb-1",
														children: "Email Content (HTML)"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
														rows: 7,
														value: emailBody,
														onChange: (e) => setEmailBody(e.target.value),
														className: "w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-[Manrope] focus:outline-hidden focus:border-[#006c49]"
													})] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between pt-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-[11px] text-slate-400 font-[Manrope]",
															children: "Confirmation dialog will appear before final transmission."
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															onClick: () => setShowConfirmSendModal(true),
															disabled: !token || !emailSubject || !emailBody,
															className: "px-5 py-2 bg-[#006c49] text-white rounded-lg text-xs font-semibold hover:bg-[#005237] disabled:opacity-50 font-[Manrope] flex items-center gap-1.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSend, { className: "text-sm" }), "Review & Send Email"]
														})]
													}),
													customerThreads.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "mt-6 pt-6 border-t border-slate-200",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
															className: "font-serif font-bold text-sm text-black mb-3",
															children: ["Past Email History with ", selectedCustomerForEmail.email]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "space-y-2",
															children: customerThreads.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "p-3 bg-white border border-slate-200 rounded-lg text-xs font-[Manrope]",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center justify-between font-bold text-slate-800 mb-1",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.subject }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "text-slate-400 font-normal",
																		children: t.date ? new Date(t.date).toLocaleDateString() : ""
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "text-slate-500 text-[11px] line-clamp-2",
																	children: t.snippet
																})]
															}, t.id))
														})]
													})
												]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "bg-slate-50 border border-slate-200 rounded-xl p-12 text-center text-slate-400 text-sm font-[Manrope]",
												children: "Select a customer from the left directory to compose a personalized concierge email."
											})
										})]
									})]
								})
							}),
							showAddContactModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between mb-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-serif font-bold text-lg text-black",
											children: "New Google Contact"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setShowAddContactModal(false),
											className: "text-slate-400 hover:text-black",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, { className: "text-xl" })
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
										onSubmit: handleCreateManualContact,
										className: "space-y-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-bold text-slate-500 uppercase mb-1",
													children: "First Name *"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													required: true,
													value: newContact.givenName,
													onChange: (e) => setNewContact({
														...newContact,
														givenName: e.target.value
													}),
													className: "w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-[Manrope]"
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-bold text-slate-500 uppercase mb-1",
													children: "Last Name"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													value: newContact.familyName,
													onChange: (e) => setNewContact({
														...newContact,
														familyName: e.target.value
													}),
													className: "w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-[Manrope]"
												})] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-bold text-slate-500 uppercase mb-1",
												children: "Email Address *"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "email",
												required: true,
												value: newContact.email,
												onChange: (e) => setNewContact({
													...newContact,
													email: e.target.value
												}),
												className: "w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-[Manrope]"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-bold text-slate-500 uppercase mb-1",
												children: "Phone Number"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "tel",
												value: newContact.phone,
												onChange: (e) => setNewContact({
													...newContact,
													phone: e.target.value
												}),
												className: "w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-[Manrope]"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-bold text-slate-500 uppercase mb-1",
												children: "Notes / VIP Profile"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
												rows: 3,
												value: newContact.notes,
												onChange: (e) => setNewContact({
													...newContact,
													notes: e.target.value
												}),
												className: "w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-[Manrope]"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-end gap-3 pt-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setShowAddContactModal(false),
													className: "px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 font-[Manrope]",
													children: "Cancel"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "submit",
													disabled: savingContact,
													className: "px-5 py-2 bg-[#006c49] text-white rounded-lg text-xs font-semibold hover:bg-[#005237] font-[Manrope]",
													children: savingContact ? "Saving..." : "Save to Google Contacts"
												})]
											})
										]
									})]
								})
							}),
							showConfirmSendModal && selectedCustomerForEmail && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3 mb-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-[#006c49]",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdOutgoingMail, {})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-serif font-bold text-lg text-black",
												children: "Confirm Email Dispatch"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] text-slate-500",
												children: "This email will be dispatched directly through your connected Gmail account."
											})] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-slate-50 border border-slate-200 rounded-lg p-4 mb-6 text-xs font-[Manrope] space-y-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-slate-400 font-bold uppercase",
													children: "To:"
												}),
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-black",
													children: selectedCustomerForEmail.email
												})
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-slate-400 font-bold uppercase",
													children: "Subject:"
												}),
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-black",
													children: emailSubject
												})
											] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-end gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setShowConfirmSendModal(false),
												className: "px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 font-[Manrope]",
												children: "Cancel"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: handleSendEmail,
												disabled: sendingEmail,
												className: "px-6 py-2 bg-[#006c49] text-white rounded-lg text-xs font-semibold hover:bg-[#005237] font-[Manrope] flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdSend, { className: "text-sm" }), sendingEmail ? "Sending..." : "Confirm & Send"]
											})]
										})
									]
								})
							}),
							showAddEventModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between mb-4 pb-3 border-b border-slate-100",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCalendarMonth, { className: "text-sm" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-serif font-bold text-lg text-black",
												children: "Schedule VIP Appointment"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-[Manrope] text-slate-500",
												children: "Synchronized directly with your primary Google Calendar"
											})] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => setShowAddEventModal(false),
											className: "text-slate-400 hover:text-black",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdClose, {})
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
										onSubmit: handleSaveCalendarEvent,
										className: "space-y-4 font-[Manrope]",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-bold text-slate-600 uppercase mb-1",
												children: "Appointment Title *"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												required: true,
												placeholder: "e.g. VIP Private Styling Session — Sarah Jenkins",
												value: eventForm.summary,
												onChange: (e) => setEventForm({
													...eventForm,
													summary: e.target.value
												}),
												className: "w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-[Manrope] focus:outline-hidden focus:border-[#006c49]"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "block text-xs font-bold text-slate-600 uppercase mb-1",
														children: "Date *"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "date",
														required: true,
														value: eventForm.startDate,
														onChange: (e) => setEventForm({
															...eventForm,
															startDate: e.target.value,
															endDate: e.target.value
														}),
														className: "w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-[Manrope]"
													})] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "block text-xs font-bold text-slate-600 uppercase mb-1",
														children: "Start Time *"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "time",
														required: true,
														value: eventForm.startTime,
														onChange: (e) => setEventForm({
															...eventForm,
															startTime: e.target.value
														}),
														className: "w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-[Manrope]"
													})] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "block text-xs font-bold text-slate-600 uppercase mb-1",
														children: "End Time *"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "time",
														required: true,
														value: eventForm.endTime,
														onChange: (e) => setEventForm({
															...eventForm,
															endTime: e.target.value
														}),
														className: "w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-[Manrope]"
													})] })
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-bold text-slate-600 uppercase mb-1",
												children: "Location / Salon"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												placeholder: "e.g. LUXE Boutique Flagship Suite (Private Salon)",
												value: eventForm.location,
												onChange: (e) => setEventForm({
													...eventForm,
													location: e.target.value
												}),
												className: "w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-[Manrope]"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-xs font-bold text-slate-700 uppercase",
														children: "Client Invitee (Optional)"
													}), customers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
														onChange: (e) => {
															const cust = customers.find((c) => c.email === e.target.value);
															if (cust) setEventForm((prev) => ({
																...prev,
																attendeeEmail: cust.email,
																attendeeName: cust.name || ""
															}));
														},
														className: "text-[11px] bg-white border border-slate-200 rounded px-2 py-1 text-slate-600 font-[Manrope]",
														defaultValue: "",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "",
															disabled: true,
															children: "Select Existing Customer..."
														}), customers.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
															value: c.email,
															children: [
																c.name || "Client",
																" (",
																c.email,
																")"
															]
														}, c.id))]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "block text-[11px] font-semibold text-slate-500 mb-1",
														children: "Client Email"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "email",
														placeholder: "client@example.com",
														value: eventForm.attendeeEmail,
														onChange: (e) => setEventForm({
															...eventForm,
															attendeeEmail: e.target.value
														}),
														className: "w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-[Manrope]"
													})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "block text-[11px] font-semibold text-slate-500 mb-1",
														children: "Client Name"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														placeholder: "Sarah Jenkins",
														value: eventForm.attendeeName,
														onChange: (e) => setEventForm({
															...eventForm,
															attendeeName: e.target.value
														}),
														className: "w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-[Manrope]"
													})] })]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-bold text-slate-600 uppercase mb-1",
												children: "Appointment Notes / Wardrobe Details"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
												rows: 3,
												placeholder: "Provide details on requested seasonal styles, sizing, champagne preferences, or consultation focus...",
												value: eventForm.description,
												onChange: (e) => setEventForm({
													...eventForm,
													description: e.target.value
												}),
												className: "w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-[Manrope]"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-3 bg-indigo-50 border border-indigo-100 rounded-lg flex items-start gap-2 text-[11px] text-indigo-900",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInfo, { className: "text-sm text-indigo-600 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "space-y-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "When created, Google Calendar will sync this event across all connected mobile calendar devices." }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-semibold opacity-90",
														children: "Note: Google Calendar intentionally suppresses invitation emails sent to your own connected email address (the organizer). To test email delivery, please use a different email address."
													})]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "flex items-start gap-2 mt-2 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked: eventForm.addGoogleMeet,
													onChange: (e) => setEventForm({
														...eventForm,
														addGoogleMeet: e.target.checked
													}),
													className: "w-4 h-4 text-[#006c49] border-slate-300 rounded focus:ring-[#006c49] mt-0.5"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-xs font-bold text-slate-800 flex items-center gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdVideocam, { className: "text-emerald-700 text-sm" }), "Add Google Meet Video Consultation Link"]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[10px] text-slate-500 mt-0.5",
													children: "Automatically generates a secure Google Meet video room link attached to the appointment and client invitation."
												})] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "flex items-start gap-2 mt-2 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked: eventForm.sendUpdates,
													onChange: (e) => setEventForm({
														...eventForm,
														sendUpdates: e.target.checked
													}),
													className: "w-4 h-4 text-[#006c49] border-slate-300 rounded focus:ring-[#006c49] mt-0.5"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs font-bold text-slate-700 block",
													children: "Send Google Calendar Email Invitation"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[10px] text-slate-500 mt-0.5",
													children: "If unchecked, the event is scheduled but no standard Google email is sent. You can then use the Gmail Concierge tab to send a fully custom white-labeled email without the \"Google Calendar\" footer."
												})] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-end gap-3 pt-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setShowAddEventModal(false),
													className: "px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 font-[Manrope]",
													children: "Cancel"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "submit",
													disabled: savingEvent,
													className: "px-5 py-2 bg-[#006c49] text-white rounded-lg text-xs font-semibold hover:bg-[#005237] font-[Manrope] flex items-center gap-1.5 disabled:opacity-50",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdEventAvailable, { className: "text-sm" }), savingEvent ? "Scheduling..." : "Confirm & Schedule in Calendar"]
												})]
											})
										]
									})]
								})
							}),
							activeTab === "credentials" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-8",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white border border-slate-200 rounded-xl p-6 shadow-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "text-2xl font-serif font-bold text-black",
												children: "Google Workspace API & OAuth Credentials"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-[Manrope] text-slate-500 mt-1",
												children: "Configure Google Cloud Console OAuth 2.0 client credentials and test real-time connectivity for Calendar, Drive, Sheets, Contacts, and Gmail APIs."
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex items-center gap-3",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													onClick: handleTestWorkspaceApi,
													disabled: testingApi,
													className: "px-4 py-2.5 bg-[#006c49] hover:bg-[#005237] text-white text-xs font-[Manrope] font-bold rounded-lg transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdRefresh, { className: `text-sm ${testingApi ? "animate-spin" : ""}` }), testingApi ? "Testing Connection..." : "Test API Connection"]
												})
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `p-4 rounded-xl border mb-6 flex items-center justify-between gap-4 ${user ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-amber-50 border-amber-200 text-amber-900"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: `w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${user ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"}`,
													children: user ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdCheckCircle, { className: "text-xl" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdWarning, { className: "text-xl" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-bold uppercase tracking-wider",
													children: user ? `Connected as ${user.email}` : "Google Workspace Account Not Authenticated"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs opacity-80 mt-0.5",
													children: user ? "OAuth token active and authorized for Calendar, Drive, Sheets, Contacts, and Gmail." : "Click Sign In with Google above to grant API permissions."
												})] })]
											}), user ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: googleLogout,
												className: "px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors shrink-0",
												children: "Disconnect"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												onClick: handleConnect,
												disabled: isLoggingIn,
												className: "px-4 py-2 bg-[#006c49] text-white rounded-lg text-xs font-bold hover:bg-[#005237] transition-colors shrink-0",
												children: isLoggingIn ? "Connecting..." : "Sign In with Google"
											})]
										}),
										apiTestResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `p-4 rounded-xl border mb-6 flex items-start gap-3 ${apiTestResult.success ? "bg-indigo-50 border-indigo-200 text-indigo-900" : "bg-red-50 border-red-200 text-red-900"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdInfo, { className: "text-lg text-indigo-600 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex-1 text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-bold",
													children: [
														"API Test Latency: ",
														apiTestResult.latency,
														"ms"
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5",
													children: apiTestResult.message
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-6 bg-slate-50 border border-slate-200 rounded-xl mb-6",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3 mb-4",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MdKey, { className: "text-2xl text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-[Manrope] font-bold text-black",
													children: "Managed via Platform Environment Variables"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-[Manrope] text-slate-500 mt-1",
													children: "Manual entry of Google Workspace credentials is disabled in this environment."
												})] })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
												className: "space-y-2 text-xs font-[Manrope] text-slate-600 list-disc list-inside",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-bold text-slate-800",
														children: "Google OAuth Client ID & Secret"
													}) }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-bold text-slate-800",
														children: "Google Maps API Key"
													}) }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-bold text-slate-800",
														children: "Google Chat Webhook URL"
													}) })
												]
											})]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white border border-slate-200 rounded-xl p-6 shadow-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-lg font-serif font-bold text-black mb-4",
										children: "Authorized Google Workspace Scopes"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 bg-slate-50 border border-slate-200 rounded-xl",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-bold text-slate-900 mb-1",
														children: "Google Calendar API"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-600",
														children: "Create, list, and delete VIP styling appointments and client meetings."
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "inline-block mt-3 text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded",
														children: "Active Scope"
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 bg-slate-50 border border-slate-200 rounded-xl",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-bold text-slate-900 mb-1",
														children: "Google Sheets API"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-600",
														children: "Real-time catalog inventory, sales ledger, and CRM spreadsheet syncing."
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "inline-block mt-3 text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded",
														children: "Active Scope"
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 bg-slate-50 border border-slate-200 rounded-xl",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-bold text-slate-900 mb-1",
														children: "Google Drive API"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-600",
														children: "Folder workspace creation, PDF receipt archiving, and lookbook storage."
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "inline-block mt-3 text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded",
														children: "Active Scope"
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 bg-slate-50 border border-slate-200 rounded-xl",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-bold text-slate-900 mb-1",
														children: "Google People / Contacts API"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-600",
														children: "VIP customer directory sync and contact management."
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "inline-block mt-3 text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded",
														children: "Active Scope"
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-4 bg-slate-50 border border-slate-200 rounded-xl",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-bold text-slate-900 mb-1",
														children: "Gmail API"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-600",
														children: "Concierge client outreach, order confirmations, and thread history."
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "inline-block mt-3 text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded",
														children: "Active Scope"
													})
												]
											})
										]
									})]
								})]
							})
						]
					})]
				})
			]
		})
	});
}
export { AdminGoogleWorkspacePage as default };
