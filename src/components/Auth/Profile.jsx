import React, { useState, useEffect } from 'react';
import { Card, Form, Button, Alert, Row, Col, Badge } from 'react-bootstrap';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function Profile() {
  const { user, updateProfile, isAdmin } = useAuth();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setAddress(user.address || '');
    }
  }, [user]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim() || !phone.trim()) {
      setError('Vui lòng nhập đầy đủ họ tên và số điện thoại!');
      return;
    }

    setLoading(true);
    const result = await updateProfile({
      name,
      phone,
      address
    });
    setLoading(false);

    if (result.success) {
      setSuccess('Cập nhật thông tin cá nhân thành công!');
    } else {
      setError(result.message);
    }
  };

  return (
    <div style={{ maxWidth: '650px', margin: '20px auto' }}>
      <Card className="shadow border-0">
        <Card.Header className="bg-dark text-white py-3 d-flex justify-content-between align-items-center">
          <h4 className="mb-0 fw-bold">👤 Hồ Sơ Cá Nhân</h4>
          <Badge bg={isAdmin ? 'danger' : 'warning'} text={isAdmin ? 'light' : 'dark'}>
            {isAdmin ? 'Quản trị viên' : 'Khách hàng'}
          </Badge>
        </Card.Header>

        <Card.Body className="p-4">
          {error && <Alert variant="danger">{error}</Alert>}
          {success && <Alert variant="success">{success}</Alert>}

          <Form onSubmit={handleSubmit}>
            <Row className="g-3 mb-4">
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-bold small">Mã tài khoản</Form.Label>
                  <Form.Control type="text" value={user.id} disabled />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-bold small">Email</Form.Label>
                  <Form.Control type="email" value={user.email} disabled />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-bold small">Họ và tên *</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Nhập họ và tên"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-bold small">Số điện thoại *</Form.Label>
                  <Form.Control
                    type="tel"
                    placeholder="Nhập số điện thoại"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>

              <Col md={12}>
                <Form.Group>
                  <Form.Label className="fw-bold small">Địa chỉ giao hàng mặc định</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Số nhà, đường, phường/xã, quận/huyện..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </Form.Group>
              </Col>
            </Row>

            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center">
              <div className="d-flex gap-2">
                <Button
                  variant="warning"
                  type="submit"
                  className="fw-bold px-4"
                  disabled={loading}
                >
                  {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
                </Button>
                <Link to="/" className="btn btn-outline-secondary">
                  Quay lại
                </Link>
              </div>
              <Link to="/change-password" className="btn btn-outline-dark">
                🔒 Đổi mật khẩu
              </Link>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </div>
  );
}

export default Profile;
