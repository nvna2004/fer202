import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Row, Col, Card, ListGroup, Badge, Form, InputGroup, Button, Spinner, Alert } from 'react-bootstrap';
import { getAllMessages, sendMessage } from '../../config/api';
import { useAuth } from '../../context/AuthContext';

function AdminChat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [selectedConvId, setSelectedConvId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  const messagesEndRef = useRef(null);

  const fetchMessages = useCallback(async (showSpinner = false) => {
    try {
      if (showSpinner) setLoading(true);
      const res = await getAllMessages();
      const sorted = (res.data || []).sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      );
      setMessages(sorted);
      setError(null);
    } catch (err) {
      console.error('Lỗi tải danh sách tin nhắn:', err);
      setError('Không thể kết nối đến máy chủ để tải tin nhắn.');
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMessages(true);
    const interval = setInterval(() => {
      fetchMessages(false);
    }, 3000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  // Nhóm tin nhắn theo conversationId
  const conversationsMap = new Map();
  messages.forEach((msg) => {
    const existing = conversationsMap.get(msg.conversationId);
    if (!existing) {
      conversationsMap.set(msg.conversationId, {
        conversationId: msg.conversationId,
        customerName: msg.customerName || 'Khách hàng',
        customerEmail: msg.customerEmail || '',
        messages: [msg],
        lastMessage: msg
      });
    } else {
      existing.messages.push(msg);
      existing.lastMessage = msg;
      if (msg.senderRole === 'CUSTOMER' && msg.customerName) {
        existing.customerName = msg.customerName;
      }
    }
  });

  const conversations = Array.from(conversationsMap.values()).sort(
    (a, b) => new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt)
  );

  // Tự động chọn cuộc hội thoại đầu tiên nếu chưa chọn
  useEffect(() => {
    if (!selectedConvId && conversations.length > 0) {
      setSelectedConvId(conversations[0].conversationId);
    }
  }, [conversations, selectedConvId]);

  const activeConversation = conversations.find((c) => c.conversationId === selectedConvId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages?.length, selectedConvId]);

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !activeConversation || sending) return;

    const newMsg = {
      id: 'MSG' + Date.now(),
      conversationId: activeConversation.conversationId,
      customerName: activeConversation.customerName,
      customerEmail: activeConversation.customerEmail,
      senderId: user?.id || 'U000',
      senderName: user?.name || 'Admin Manager',
      senderRole: 'ADMIN',
      content: replyText.trim(),
      createdAt: new Date().toISOString()
    };

    try {
      setSending(true);
      const res = await sendMessage(newMsg);
      setMessages((prev) => [...prev, res.data]);
      setReplyText('');
    } catch (err) {
      console.error('Lỗi gửi phản hồi:', err);
      alert('Gửi tin nhắn thất bại!');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center my-5 py-5">
        <Spinner animation="border" variant="warning" />
        <p className="mt-3 text-muted">Đang tải hộp thư khách hàng...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3 className="fw-bold mb-0 border-start border-4 border-warning ps-2">
          💬 Tin Nhắn Khách Hàng (Admin Chat)
        </h3>
        <Badge bg="dark" className="px-3 py-2">
          {conversations.length} cuộc hội thoại
        </Badge>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Row className="g-3">
        {/* Danh sách hội thoại */}
        <Col md={4}>
          <Card className="shadow-sm border-0" style={{ height: '540px' }}>
            <Card.Header className="bg-dark text-white fw-bold py-3">
              Danh sách khách hàng
            </Card.Header>
            <ListGroup variant="flush" className="overflow-auto flex-grow-1">
              {conversations.length === 0 ? (
                <ListGroup.Item className="text-center text-muted py-5">
                  Chưa có tin nhắn nào từ khách hàng.
                </ListGroup.Item>
              ) : (
                conversations.map((conv) => {
                  const isActive = conv.conversationId === selectedConvId;
                  const needReply = conv.lastMessage.senderRole === 'CUSTOMER';
                  return (
                    <ListGroup.Item
                      key={conv.conversationId}
                      action
                      active={isActive}
                      onClick={() => setSelectedConvId(conv.conversationId)}
                      className="py-3 border-bottom"
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <strong className="text-truncate">{conv.customerName}</strong>
                        {needReply && (
                          <Badge bg="danger" pill>
                            Mới
                          </Badge>
                        )}
                      </div>
                      <div
                        className={`small text-truncate ${isActive ? 'text-white-50' : 'text-muted'}`}
                      >
                        {conv.lastMessage.senderRole === 'ADMIN' ? 'Bạn: ' : ''}
                        {conv.lastMessage.content}
                      </div>
                      <small
                        className={isActive ? 'text-white-50' : 'text-secondary'}
                        style={{ fontSize: '0.72rem' }}
                      >
                        {new Date(conv.lastMessage.createdAt).toLocaleString('vi-VN')}
                      </small>
                    </ListGroup.Item>
                  );
                })
              )}
            </ListGroup>
          </Card>
        </Col>

        {/* Cửa sổ chat chi tiết */}
        <Col md={8}>
          <Card className="shadow-sm border-0" style={{ height: '540px' }}>
            {activeConversation ? (
              <>
                <Card.Header className="bg-white py-3 border-bottom d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="fw-bold mb-0">👤 {activeConversation.customerName}</h6>
                    <small className="text-muted">
                      {activeConversation.customerEmail} • ID: {activeConversation.conversationId}
                    </small>
                  </div>
                  <Badge bg="success">Đang kết nối</Badge>
                </Card.Header>

                <Card.Body
                  className="overflow-auto p-3 d-flex flex-column gap-2"
                  style={{ backgroundColor: '#f8f9fa', flex: 1 }}
                >
                  {activeConversation.messages.map((msg) => {
                    const isAdminMsg = msg.senderRole === 'ADMIN';
                    return (
                      <div
                        key={msg.id}
                        className={`d-flex flex-column ${isAdminMsg ? 'align-items-end' : 'align-items-start'}`}
                      >
                        <small className="text-muted mb-1" style={{ fontSize: '0.75rem' }}>
                          {isAdminMsg ? `Bạn (${msg.senderName})` : msg.senderName} •{' '}
                          {new Date(msg.createdAt).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </small>
                        <div
                          className={`px-3 py-2 rounded-3 shadow-sm ${
                            isAdminMsg ? 'bg-primary text-white' : 'bg-white text-dark border'
                          }`}
                          style={{ maxWidth: '75%', wordBreak: 'break-word' }}
                        >
                          {msg.content}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </Card.Body>

                <Card.Footer className="bg-white p-3 border-top">
                  <Form onSubmit={handleSendReply}>
                    <InputGroup>
                      <Form.Control
                        type="text"
                        placeholder={`Trả lời ${activeConversation.customerName}...`}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        disabled={sending}
                      />
                      <Button
                        variant="warning"
                        type="submit"
                        className="fw-bold px-4"
                        disabled={sending || !replyText.trim()}
                      >
                        {sending ? 'Đang gửi...' : 'Gửi phản hồi'}
                      </Button>
                    </InputGroup>
                  </Form>
                </Card.Footer>
              </>
            ) : (
              <Card.Body className="d-flex align-items-center justify-content-center text-muted">
                Chọn một cuộc hội thoại ở bên trái để bắt đầu trả lời khách hàng.
              </Card.Body>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export default AdminChat;
