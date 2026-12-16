import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Card, Button, Form, InputGroup, Spinner } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { getMessagesByConversationId, sendMessage } from '../config/api';

function getOrCreateGuestId() {
  let guestId = localStorage.getItem('freshfruit_guest_chat_id');
  if (!guestId) {
    guestId = 'GUEST_' + Date.now().toString().slice(-6);
    localStorage.setItem('freshfruit_guest_chat_id', guestId);
  }
  return guestId;
}

function ChatWidget() {
  const { user, isAdmin } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [guestName, setGuestName] = useState(() => localStorage.getItem('freshfruit_guest_chat_name') || '');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef(null);

  const conversationId = user ? user.id : getOrCreateGuestId();
  const displayName = user ? user.name : (guestName.trim() || 'Khách vãng lai');

  const fetchMessages = useCallback(async (showSpinner = false) => {
    try {
      if (showSpinner) setLoading(true);
      const res = await getMessagesByConversationId(conversationId);
      const sorted = (res.data || []).sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      );
      setMessages(sorted);
    } catch (err) {
      console.error('Lỗi tải tin nhắn:', err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    if (!isOpen || isAdmin) return;
    fetchMessages(true);
    const interval = setInterval(() => {
      fetchMessages(false);
    }, 3000);
    return () => clearInterval(interval);
  }, [isOpen, isAdmin, fetchMessages]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Admin dùng trang /admin/chat riêng
  if (isAdmin) {
    return null;
  }

  const handleGuestNameChange = (e) => {
    const val = e.target.value;
    setGuestName(val);
    localStorage.setItem('freshfruit_guest_chat_name', val);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || sending) return;

    const newMsg = {
      id: 'MSG' + Date.now(),
      conversationId,
      customerName: displayName,
      customerEmail: user ? user.email : 'Khách vãng lai',
      senderId: conversationId,
      senderName: displayName,
      senderRole: 'CUSTOMER',
      content: inputText.trim(),
      createdAt: new Date().toISOString()
    };

    try {
      setSending(true);
      const res = await sendMessage(newMsg);
      setMessages((prev) => [...prev, res.data]);
      setInputText('');
    } catch (err) {
      console.error('Lỗi gửi tin nhắn:', err);
      alert('Không thể gửi tin nhắn. Hãy kiểm tra lại kết nối máy chủ!');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 1050
      }}
    >
      {!isOpen ? (
        <Button
          variant="warning"
          size="lg"
          className="rounded-pill shadow-lg fw-bold px-4 py-2 d-flex align-items-center gap-2 border border-dark border-opacity-10"
          onClick={() => setIsOpen(true)}
        >
          <span>💬</span>
          <span>Chat với Admin</span>
        </Button>
      ) : (
        <Card
          className="shadow-lg border-0"
          style={{ width: '350px', maxWidth: 'calc(100vw - 32px)', height: '460px' }}
        >
          <Card.Header className="bg-dark text-white d-flex justify-content-between align-items-center py-2 px-3">
            <div>
              <div className="fw-bold">💬 Hỗ trợ trực tuyến</div>
              <small className="text-warning">Chat với Quản trị viên</small>
            </div>
            <Button
              variant="outline-light"
              size="sm"
              className="border-0 py-0 px-2"
              onClick={() => setIsOpen(false)}
              title="Đóng chat"
            >
              ✕
            </Button>
          </Card.Header>

          {!user && (
            <div className="bg-light px-3 py-2 border-bottom">
              <Form.Control
                size="sm"
                type="text"
                placeholder="Nhập tên của bạn (tùy chọn)..."
                value={guestName}
                onChange={handleGuestNameChange}
              />
            </div>
          )}

          <Card.Body
            className="overflow-auto p-3 d-flex flex-column gap-2"
            style={{ backgroundColor: '#f8f9fa', flex: 1 }}
          >
            {loading ? (
              <div className="text-center my-auto">
                <Spinner animation="border" size="sm" variant="warning" />
                <div className="small text-muted mt-1">Đang tải hội thoại...</div>
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center text-muted small my-auto px-3">
                👋 Xin chào <strong>{displayName}</strong>! Bạn cần tư vấn về trái cây, đơn hàng hay mã giảm giá? Hãy nhắn tin cho Admin nhé.
              </div>
            ) : (
              messages.map((msg) => {
                const isCustomer = msg.senderRole !== 'ADMIN';
                return (
                  <div
                    key={msg.id}
                    className={`d-flex flex-column ${isCustomer ? 'align-items-end' : 'align-items-start'}`}
                  >
                    <small className="text-muted mb-1" style={{ fontSize: '0.72rem' }}>
                      {isCustomer ? 'Bạn' : `👑 ${msg.senderName}`} •{' '}
                      {new Date(msg.createdAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </small>
                    <div
                      className={`px-3 py-2 rounded-3 shadow-sm ${
                        isCustomer ? 'bg-warning text-dark' : 'bg-white text-dark border'
                      }`}
                      style={{ maxWidth: '82%', wordBreak: 'break-word', fontSize: '0.9rem' }}
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </Card.Body>

          <Card.Footer className="bg-white p-2 border-top">
            <Form onSubmit={handleSend}>
              <InputGroup>
                <Form.Control
                  type="text"
                  placeholder="Nhập tin nhắn..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={sending}
                />
                <Button variant="dark" type="submit" disabled={sending || !inputText.trim()}>
                  Gửi
                </Button>
              </InputGroup>
            </Form>
          </Card.Footer>
        </Card>
      )}
    </div>
  );
}

export default ChatWidget;
