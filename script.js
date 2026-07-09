// ============================================================================
// STYLESHOP - TỆP "BỘ NÃO" CỦA TOÀN BỘ TRANG WEB (script.js)
// ============================================================================
// Tệp này chứa toàn bộ đoạn code JavaScript giúp trang web hoạt động được:
// đăng nhập/đăng xuất, giỏ hàng, đặt hàng, trang quản trị sản phẩm, đổi mật
// khẩu, hồ sơ cá nhân, lịch sử mua hàng... Mọi trang .html trong dự án
// (index.html, login.html, admin.html, v.v.) đều đang gọi tới các đoạn code
// nằm trong tệp này để "hoạt động" (không chỉ đứng yên như một tờ giấy).
//
// HAI ĐIỀU QUAN TRỌNG CẦN BIẾT (dành cho người không rành code):
//
// 1) "localStorage" là gì?
//    Đây là một chỗ lưu trữ nhỏ nằm ngay trên trình duyệt (Chrome, Cốc Cốc,
//    Safari...) của người dùng - giống như một cuốn sổ tay cá nhân để ngay
//    trên máy. Tài khoản, giỏ hàng, đơn hàng trong bản demo này đều được
//    ghi vào "cuốn sổ" đó, KHÔNG được gửi lên một máy chủ thật nào cả.
//    Vì vậy:
//      - Dữ liệu chỉ tồn tại trên đúng máy/đúng trình duyệt đang dùng.
//      - Nếu xóa lịch sử duyệt web (xóa cache/cookies) hoặc mở bằng trình
//        duyệt khác/máy khác, dữ liệu tài khoản-giỏ hàng-đơn hàng sẽ mất
//        hoặc không đồng bộ.
//      - Mật khẩu bị lưu ở dạng chữ thường, KHÔNG được mã hóa, nên cách làm
//        này CHỈ phù hợp để demo giao diện, không nên dùng cho web bán
//        hàng thật ngoài đời.
//
// 2) Riêng "Sản phẩm" thì khác:
//    Phần thêm/sửa/xóa sản phẩm (trang Admin) và tải danh sách sản phẩm
//    (trang chủ, trang chi tiết sản phẩm) đều gọi tới 1 địa chỉ Internet
//    thật gọi là API_URL (dòng ngay bên dưới đây) - đây là một kho dữ liệu
//    miễn phí (mockapi.io) dùng để demo, nên dữ liệu sản phẩm được lưu thật
//    sự "trên mạng" chứ không chỉ nằm trên máy của một người dùng.
//    (Tệp products.json được tải lên cùng dự án hiện KHÔNG được trang web
//    này sử dụng - toàn bộ sản phẩm hiển thị thực tế đều lấy từ API_URL).
// ============================================================================

// Đây là "địa chỉ kho hàng" trên mạng - nơi toàn bộ danh sách sản phẩm (tên,
// giá, hình ảnh...) được lưu trữ thật sự. Mỗi khi trang web cần lấy danh
// sách sản phẩm, hoặc thêm/sửa/xóa sản phẩm, nó sẽ "hỏi" tới địa chỉ này.
const API_URL = 'https://6a40c3771ff1d27becc0f41c.mockapi.io/products';
// Nơi tạm giữ danh sách sản phẩm SAU KHI đã tải về từ mạng, để các chức
// năng khác (tìm kiếm, lọc theo danh mục...) có thể dùng lại ngay mà
// không cần tải lại từ đầu mỗi lần người dùng gõ chữ tìm kiếm.
let allProducts = [];

/* ==========================================
   KHỞI TẠO ỨNG DỤNG
========================================== */
// Đoạn dưới đây sẽ tự động chạy NGAY khi một trang bất kỳ của web vừa
// mở/tải xong - giống như "danh sách việc cần chuẩn bị" mỗi khi có người
// vào trang. Nó sẽ kiểm tra xem trang đang mở là trang nào (trang chủ,
// trang quản trị, trang thanh toán...) rồi mới quyết định cần tải/chuẩn
// bị những gì riêng cho trang đó.
document.addEventListener('DOMContentLoaded', () => {
    seedDemoUser();

    // Bảo vệ trang Admin: bắt buộc đăng nhập mới được vào
    if (document.getElementById('admin-product-list') && !requireAuth('admin.html')) return;
    // Bảo vệ trang đổi mật khẩu: bắt buộc đăng nhập mới được vào
    if (document.getElementById('currentPassword') && !requireAuth('doimatkhau.html')) return;

    renderAccountNav();
    updateCartUI();
    bindCheckoutButtons();

    // Nếu trang đang mở có khung chứa lưới sản phẩm (tức là TRANG CHỦ):
    if (document.getElementById('product-container')) {
        loadHomeData();
        const searchInp = document.getElementById('searchInput');
        const catFilter = document.getElementById('categoryFilter');
        if (searchInp) searchInp.addEventListener('input', filterHomeProducts);
        if (catFilter) catFilter.addEventListener('change', filterHomeProducts);
    }
    // Nếu trang đang mở là TRANG CHI TIẾT SẢN PHẨM, tải thông tin sản phẩm đó lên
    if (document.getElementById('product-detail-container')) loadProductDetail();
    // Nếu trang đang mở là TRANG THANH TOÁN, hiện giỏ hàng + tính tiền
    if (document.getElementById('checkout-container')) renderCheckoutPage();
    // Nếu trang đang mở là TRANG QUẢN TRỊ (admin):
    if (document.getElementById('admin-product-list')) {
        const user = getCurrentUser();
        const label = document.getElementById('adminUserLabel');
        if (label && user) label.innerText = `Xin chào, ${user.name}`;
        loadAdminData();
        const adminSearch = document.getElementById('adminSearchInput');
        if (adminSearch) adminSearch.addEventListener('input', filterAdminProducts);
    }
    // Nếu trang đang mở là TRANG LỊCH SỬ MUA HÀNG, tải danh sách đơn hàng đã đặt
    if (document.getElementById('order-history-list')) loadOrderHistory();
    // Nếu trang đang mở là TRANG THÔNG TIN CÁ NHÂN, đổ dữ liệu hồ sơ lên form
    if (document.getElementById('profileName')) loadProfilePage();
});

/* ==========================================
   TÀI KHOẢN / ĐĂNG NHẬP
   (Mô phỏng phía trình duyệt bằng localStorage - không phải hệ thống
   xác thực an toàn thật sự, chỉ phục vụ mục đích demo giao diện)
========================================== */
// Giải thích thêm: toàn bộ phần "tài khoản" bên dưới KHÔNG kết nối với máy
// chủ thật nào - tài khoản/mật khẩu chỉ được lưu ngay trên trình duyệt
// (xem ghi chú "localStorage" ở đầu tệp).
//
// Hàm này chạy để "gieo sẵn" 1 tài khoản demo, giúp người xem có tài khoản
// để thử đăng nhập ngay mà không cần tự đăng ký trước (chỉ chạy 1 lần duy
// nhất, lần đầu tiên mở web khi chưa có tài khoản nào).
function seedDemoUser() {
    let users = JSON.parse(localStorage.getItem('users')) || [];
    if (users.length === 0) {
        users = [{
            name: 'Me Me',
            email: 'meme@styleshop.vn',
            password: '123456',
            phone: '',
            address: '',
            avatar: ''
        }];
        localStorage.setItem('users', JSON.stringify(users));
    }
    return users;
}
// Lấy toàn bộ danh sách tài khoản người dùng đang được lưu trong trình duyệt
function getUsers() { return JSON.parse(localStorage.getItem('users')) || []; }
// Ghi đè lại danh sách tài khoản người dùng vào trình duyệt (sau khi có thay đổi)
function saveUsers(users) { localStorage.setItem('users', JSON.stringify(users)); }
// Kiểm tra xem hiện tại có ai đang đăng nhập hay không (đọc "phiên đăng nhập")
function getAuth() { return JSON.parse(localStorage.getItem('auth')) || null; }
// Lấy thông tin đầy đủ (tên, email, số điện thoại, ảnh...) của người đang đăng nhập
function getCurrentUser() {
    const auth = getAuth();
    if (!auth) return null;
    return getUsers().find(u => u.email === auth.email) || null;
}
// Kiểm tra email + mật khẩu người dùng nhập vào có khớp với 1 tài khoản đã lưu không
function loginUser(email, password) {
    const user = getUsers().find(u => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password);
    if (!user) return false;
    localStorage.setItem('auth', JSON.stringify({ email: user.email }));
    return true;
}
// Hàm này chạy khi người dùng bấm nút "Đăng Nhập" trên trang login.html
function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errorBox = document.getElementById('loginError');
    if (loginUser(email, password)) {
        const redirect = new URLSearchParams(window.location.search).get('redirect');
        window.location.href = redirect || 'index.html';
    } else if (errorBox) {
        errorBox.innerText = 'Email hoặc mật khẩu không đúng. Vui lòng thử lại.';
        errorBox.style.display = 'block';
    }
    return false;
}
// Hàm đăng xuất: xóa thông tin "đang đăng nhập" rồi đưa người dùng về trang chủ
function logout() {
    localStorage.removeItem('auth');
    window.location.href = 'index.html';
}
// Hàm "gác cổng": dùng cho các trang bắt buộc phải đăng nhập mới xem được
// (trang Admin, trang Đổi mật khẩu). Nếu chưa đăng nhập, tự động đưa người
// dùng sang trang đăng nhập, đồng thời ghi nhớ để sau khi đăng nhập xong sẽ
// tự quay lại đúng trang này.
function requireAuth(currentPage) {
    if (!getAuth()) {
        window.location.href = `login.html?redirect=${encodeURIComponent(currentPage)}`;
        return false;
    }
    return true;
}
// Hàm này chạy khi người dùng bấm nút "Cập Nhật Mật Khẩu" ở trang đổi mật khẩu
function handleChangePassword() {
    const auth = getAuth();
    if (!auth) { window.location.href = 'login.html?redirect=doimatkhau.html'; return; }

    const current = document.getElementById('currentPassword').value;
    const next = document.getElementById('newPassword').value;
    const confirmVal = document.getElementById('confirmPassword').value;
    const msgBox = document.getElementById('changePwMsg');
    const showMsg = (text, type) => {
        if (!msgBox) return;
        msgBox.className = `alert alert-${type} py-2 small`;
        msgBox.innerText = text;
        msgBox.style.display = 'block';
    };

    let users = getUsers();
    const idx = users.findIndex(u => u.email === auth.email);
    if (idx === -1) return;

    // Lần lượt kiểm tra từng điều kiện trước khi cho đổi mật khẩu: mật khẩu
    // hiện tại phải đúng, mật khẩu mới phải đủ dài, và 2 lần nhập mật khẩu
    // mới phải giống nhau. Sai điều kiện nào thì dừng lại và báo lỗi ngay.
    if (users[idx].password !== current) { showMsg('Mật khẩu hiện tại không đúng.', 'danger'); return; }
    if (!next || next.length < 6) { showMsg('Mật khẩu mới cần tối thiểu 6 ký tự.', 'danger'); return; }
    if (next !== confirmVal) { showMsg('Xác nhận mật khẩu mới không khớp.', 'danger'); return; }

    users[idx].password = next;
    saveUsers(users);
    showMsg('Đổi mật khẩu thành công!', 'success');
    ['currentPassword', 'newPassword', 'confirmPassword'].forEach(id => document.getElementById(id).value = '');
}

/* ==========================================
   THANH TÀI KHOẢN TRÊN NAVBAR (đồng bộ cho mọi trang)
========================================== */
// ------------------------------------------------------------------------
// Đây là đoạn hiển thị góc trên bên phải của MỌI trang: nếu chưa đăng nhập
// sẽ hiện nút "Đăng Nhập"; nếu đã đăng nhập sẽ hiện ảnh đại diện + tên,
// kèm menu sổ xuống (Trang quản trị, Thông tin cá nhân, Lịch sử mua hàng,
// Đổi mật khẩu, Đăng xuất).
// ------------------------------------------------------------------------
function renderAccountNav() {
    const container = document.getElementById('account-nav');
    if (!container) return;
    const user = getCurrentUser();
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';

    if (!user) {
        container.innerHTML = `
            <a href="login.html?redirect=${encodeURIComponent(currentPage)}" class="btn btn-dark px-3 py-2 fw-medium rounded-1 btn-hover-scale">
                <i class="bi bi-box-arrow-in-right me-1"></i> <span class="d-none d-sm-inline">Đăng Nhập</span>
            </a>`;
        return;
    }

    const avatarUrl = user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`;
    const activeCls = (page) => currentPage === page ? 'active' : '';

    container.innerHTML = `
        <div class="dropdown">
            <button class="btn btn-light dropdown-toggle d-flex align-items-center gap-2 border-0 shadow-sm rounded-pill px-3 py-2" type="button" data-bs-toggle="dropdown" aria-expanded="false" style="background: #f8f9fa;">
                <img src="${avatarUrl}" alt="Avatar" class="rounded-circle" width="30" height="30" style="object-fit: cover;">
                <span class="fw-bold text-dark d-none d-sm-inline">${user.name}</span>
            </button>
            <ul class="dropdown-menu dropdown-menu-end shadow border-0 mt-2 p-2" style="border-radius: 12px; min-width: 220px;">
                <li><a class="dropdown-item py-2 fw-medium ${activeCls('admin.html')}" href="admin.html"><i class="bi bi-person-workspace me-2 text-primary"></i>Trang quản trị</a></li>
                <li><a class="dropdown-item py-2 fw-medium ${activeCls('thongtincanhan.html')}" href="thongtincanhan.html"><i class="bi bi-person-circle me-2 text-success"></i>Thông tin cá nhân</a></li>
                <li><a class="dropdown-item py-2 fw-medium ${activeCls('lichsumuahang.html')}" href="lichsumuahang.html"><i class="bi bi-clock-history me-2 text-warning"></i>Lịch sử mua hàng</a></li>
                <li><hr class="dropdown-divider"></li>
                <li><a class="dropdown-item py-2 fw-medium ${activeCls('doimatkhau.html')}" href="doimatkhau.html"><i class="bi bi-shield-lock me-2 text-secondary"></i>Đổi mật khẩu</a></li>
                <li><a class="dropdown-item py-2 fw-medium text-danger" href="#" onclick="logout(); return false;"><i class="bi bi-box-arrow-right me-2"></i>Đăng xuất</a></li>
            </ul>
        </div>`;
}

/* ==========================================
   HỒ SƠ CÁ NHÂN
========================================== */
// ------------------------------------------------------------------------
// Đoạn này phục vụ trang "Thông tin cá nhân": hiện thông tin hiện có của
// người dùng lên form, cho phép sửa và lưu lại, và cho phép đổi ảnh đại diện.
// ------------------------------------------------------------------------
//
// Hàm này chạy khi mở trang Thông tin cá nhân: đổ dữ liệu người dùng (tên,
// email, số điện thoại, địa chỉ, ảnh) đã lưu trước đó vào các ô trên form.
function loadProfilePage() {
    const user = getCurrentUser();
    const banner = document.getElementById('profileLoginBanner');
    const formArea = document.getElementById('profileFormArea');

    if (!user) {
        if (banner) banner.style.display = 'block';
        if (formArea) formArea.style.display = 'none';
        return;
    }
    if (banner) banner.style.display = 'none';
    if (formArea) formArea.style.display = '';

    document.getElementById('profileName').value = user.name || '';
    document.getElementById('profileEmail').value = user.email || '';
    document.getElementById('profilePhone').value = user.phone || '';
    document.getElementById('profileAddress').value = user.address || '';
    const avatarImg = document.getElementById('profileAvatarImg');
    if (avatarImg) avatarImg.src = user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random&size=150`;
    const displayName = document.getElementById('profileDisplayName');
    if (displayName) displayName.innerText = user.name || '';
}
// Hàm này chạy khi bấm nút "Lưu Thay Đổi" trên trang thông tin cá nhân
function saveProfile() {
    const auth = getAuth();
    if (!auth) { alert('Vui lòng đăng nhập để lưu thông tin.'); return; }
    let users = getUsers();
    const idx = users.findIndex(u => u.email === auth.email);
    if (idx === -1) return;

    const newName = document.getElementById('profileName').value.trim();
    users[idx].name = newName || users[idx].name;
    users[idx].phone = document.getElementById('profilePhone').value.trim();
    users[idx].address = document.getElementById('profileAddress').value.trim();
    saveUsers(users);
    renderAccountNav();
    const displayName = document.getElementById('profileDisplayName');
    if (displayName) displayName.innerText = users[idx].name;
    alert('Cập nhật thông tin thành công!');
}
// Hàm này chạy khi người dùng chọn 1 tệp ảnh để làm ảnh đại diện mới. Ảnh
// được đọc và lưu trực tiếp trong trình duyệt (không tải lên máy chủ nào),
// nên ảnh đại diện này chỉ hiển thị được trên đúng máy/trình duyệt đó.
function changeAvatar(input) {
    const auth = getAuth();
    if (!auth) { alert('Vui lòng đăng nhập để đổi ảnh đại diện.'); return; }
    const file = input.files && input.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { alert('Vui lòng chọn một tệp hình ảnh.'); return; }

    const reader = new FileReader();
    reader.onload = (e) => {
        let users = getUsers();
        const idx = users.findIndex(u => u.email === auth.email);
        if (idx === -1) return;
        users[idx].avatar = e.target.result;
        saveUsers(users);
        const avatarImg = document.getElementById('profileAvatarImg');
        if (avatarImg) avatarImg.src = e.target.result;
        renderAccountNav();
    };
    reader.readAsDataURL(file);
}

/* ==========================================
   LỊCH SỬ MUA HÀNG & CHI TIẾT ĐƠN HÀNG
========================================== */
// ------------------------------------------------------------------------
// Đoạn này phục vụ trang "Lịch sử mua hàng": liệt kê các đơn hàng đã đặt,
// cho phép xem chi tiết từng đơn, và hủy đơn nếu đơn đó còn đang ở trạng
// thái "Đang Xử Lý".
// ------------------------------------------------------------------------
//
// Tải và hiển thị toàn bộ danh sách đơn hàng đã đặt (đang lưu trong trình duyệt)
function loadOrderHistory() {
    const tbody = document.getElementById('order-history-list');
    let orders = JSON.parse(localStorage.getItem('orders')) || [];

    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center py-5 text-muted fw-medium">Bạn chưa có đơn hàng nào.</td></tr>';
        return;
    }

    tbody.innerHTML = orders.map(order => {
        let firstItemName = order.items[0].name;
        let extraCount = order.items.length - 1;
        let productDesc = `<span class="text-truncate fw-medium d-inline-block" style="max-width: 150px;">${firstItemName}</span>`;
        if (extraCount > 0) productDesc += ` <span class="badge bg-secondary rounded-pill">+${extraCount} SP</span>`;

        // Chọn màu nhãn trạng thái: vàng = đang xử lý, xanh lá = giao thành
        // công, đỏ = đã hủy
        let badgeClass = "bg-warning text-dark";
        if (order.status === 'Giao Thành Công') badgeClass = "bg-success text-white";
        if (order.status === 'Đã Hủy') badgeClass = "bg-danger text-white";

        // Nút "Xem Chi Tiết" luôn hiện; nút "Hủy Đơn" chỉ hiện thêm khi đơn
        // đang ở trạng thái "Đang Xử Lý" (đơn đã giao/đã hủy thì không hủy được nữa)
        let actions = `<button class="btn btn-outline-dark btn-sm rounded-pill fw-medium px-3" onclick="viewOrderDetails('${order.id}')">Xem Chi Tiết</button>`;
        if (order.status === 'Đang Xử Lý') {
            actions += `<button class="btn btn-outline-danger btn-sm rounded-pill fw-medium px-3" onclick="cancelOrder('${order.id}')">Hủy Đơn</button>`;
        }

        return `
            <tr>
                <td class="fw-bold text-dark px-4">${order.id}</td>
                <td class="text-start">${productDesc}</td>
                <td class="text-muted">${order.date}</td>
                <td class="fw-bold text-danger">${Number(order.total).toLocaleString('vi-VN')} đ</td>
                <td><span class="badge ${badgeClass} px-3 py-2 rounded-pill">${order.status}</span></td>
                <td><div class="d-flex flex-column flex-md-row gap-2 justify-content-center align-items-center">${actions}</div></td>
            </tr>`;
    }).join('');
}
// Hàm hủy đơn hàng: hỏi xác nhận trước, rồi đổi trạng thái đơn thành "Đã Hủy"
function cancelOrder(orderId) {
    if (!confirm('Bạn có chắc chắn muốn hủy đơn hàng này?')) return;
    let orders = JSON.parse(localStorage.getItem('orders')) || [];
    const order = orders.find(o => o.id === orderId);
    if (order) {
        order.status = 'Đã Hủy';
        localStorage.setItem('orders', JSON.stringify(orders));
        loadOrderHistory();
    }
}
// Hiện cửa sổ (popup) xem chi tiết 1 đơn hàng cụ thể: từng sản phẩm, số
// lượng, giá tiền, thông tin người nhận và phương thức thanh toán đã chọn
function viewOrderDetails(orderId) {
    let orders = JSON.parse(localStorage.getItem('orders')) || [];
    let order = orders.find(o => o.id === orderId);
    if (!order) return;

    document.getElementById('modal-order-id').innerText = order.id;
    document.getElementById('modal-order-total').innerText = Number(order.total).toLocaleString('vi-VN') + ' đ';

    const itemsContainer = document.getElementById('modal-order-items');
    let infoHtml = '';
    if (order.customer || order.paymentMethod) {
        infoHtml = `
            <div class="mb-3 p-3 bg-light rounded-3 small">
                ${order.customer ? `<div class="fw-medium text-dark"><i class="bi bi-geo-alt me-2 text-danger"></i>${order.customer.name} - ${order.customer.phone}</div><div class="text-muted mb-2 ms-4">${order.customer.address}</div>` : ''}
                ${order.paymentMethod ? `<div class="text-dark"><i class="bi bi-wallet2 me-2 text-success"></i>${order.paymentMethod}</div>` : ''}
            </div>`;
    }

    itemsContainer.innerHTML = infoHtml + order.items.map(item => `
        <div class="d-flex justify-content-between align-items-center mb-3 border-bottom pb-3">
            <div class="d-flex align-items-center gap-3">
                <img src="${item.image}" class="img-thumbnail" style="width: 70px; height: 70px; object-fit: cover;" onerror="this.src='https://via.placeholder.com/70x70'">
                <div>
                    <h6 class="mb-1 fw-bold text-dark">${item.name}</h6>
                    ${(item.size || item.color) ? `<div class="text-muted small mb-1">${item.size ? 'Size ' + item.size : ''}${item.size && item.color ? ' • ' : ''}${item.color ? 'Màu ' + item.color : ''}</div>` : ''}
                    <span class="text-muted">Số lượng: <strong>${item.quantity}</strong></span>
                </div>
            </div>
            <span class="text-dark fw-bold fs-6">${Number(item.price * item.quantity).toLocaleString('vi-VN')} đ</span>
        </div>`).join('');

    new bootstrap.Modal(document.getElementById('orderDetailModal')).show();
}

/* ==========================================
   TRANG THANH TOÁN & ĐẶT HÀNG
========================================== */
// ------------------------------------------------------------------------
// Đoạn này phục vụ trang "Thanh Toán" (thanhtoan.html): hiện giỏ hàng,
// tính phí giao hàng + tổng tiền, và xử lý khi bấm nút "ĐẶT HÀNG".
// ------------------------------------------------------------------------
//
// Chạy khi mở trang thanh toán: tự động điền sẵn thông tin người dùng (nếu
// đã đăng nhập) và hiện danh sách sản phẩm đang có trong giỏ hàng
function renderCheckoutPage() {
    const user = getCurrentUser();
    if (user) {
        const map = { custName: user.name, custEmail: user.email, custPhone: user.phone, custAddress: user.address };
        Object.keys(map).forEach(id => {
            const el = document.getElementById(id);
            if (el && map[id]) el.value = map[id];
        });
    }

    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const itemList = document.getElementById('checkout-items-list');

    if (cart.length === 0) {
        itemList.innerHTML = '<p class="text-danger text-center fw-medium py-3">Giỏ hàng của bạn đang trống!</p>';
        document.getElementById('checkout-subtotal').innerText = '0 đ';
        document.getElementById('checkout-total-price').innerText = '0 đ';
        return;
    }

    let subtotal = 0;
    itemList.innerHTML = cart.map(item => {
        let itemTotal = item.price * item.quantity;
        subtotal += itemTotal;
        return `
            <div class="d-flex justify-content-between align-items-center mb-3">
                <span class="text-secondary" style="font-size: 0.95rem;">
                    ${item.name} <strong class="text-dark">x ${item.quantity}</strong>
                    ${(item.size || item.color) ? `<br><span class="text-muted" style="font-size:0.8rem;">${item.size ? 'Size ' + item.size : ''}${item.size && item.color ? ' • ' : ''}${item.color ? 'Màu ' + item.color : ''}</span>` : ''}
                </span>
                <span class="text-dark fw-medium" style="font-size: 0.95rem;">${Number(itemTotal).toLocaleString('vi-VN')} đ</span>
            </div>`;
    }).join('');

    document.getElementById('checkout-subtotal').innerText = `${Number(subtotal).toLocaleString('vi-VN')} đ`;
    const shipFast = document.getElementById('shipFast');
    updateCheckoutTotal(shipFast && shipFast.checked ? 50000 : 30000);
    togglePaymentInfo();
}
// Tính lại và hiện "Phí giao hàng" + "Tổng cộng" mỗi khi người dùng đổi
// phương thức giao hàng (Tiêu chuẩn 30.000đ / Nhanh 50.000đ)
function updateCheckoutTotal(shippingFee) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    let subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const feeDisplay = document.getElementById('checkout-shipping-fee');
    if (feeDisplay) feeDisplay.innerText = `${Number(shippingFee).toLocaleString('vi-VN')} đ`;
    const totalDisplay = document.getElementById('checkout-total-price');
    if (totalDisplay) totalDisplay.innerText = `${Number(subtotal + shippingFee).toLocaleString('vi-VN')} đ`;
}
// Hiện/ẩn dòng ghi chú "Thông tin chuyển khoản sẽ được gửi sau..." tùy theo
// phương thức thanh toán đang chọn có phải trả tiền mặt khi nhận hàng (COD)
// hay không
function togglePaymentInfo() {
    const note = document.getElementById('bankInfoNote');
    if (!note) return;
    const selected = document.querySelector('input[name="paymentMethod"]:checked');
    note.style.display = (selected && selected.id !== 'payCOD') ? 'block' : 'none';
}
// Hàm này chạy khi người dùng bấm nút "ĐẶT HÀNG": kiểm tra thông tin đã
// điền, tạo ra 1 đơn hàng mới, lưu vào lịch sử mua hàng, rồi xóa trắng giỏ
// hàng và hiện thông báo "Đặt Hàng Thành Công"
function processOrder() {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (cart.length === 0) {
        alert("Giỏ hàng trống! Không thể đặt hàng.");
        window.location.href = "index.html";
        return;
    }

    const name = document.getElementById('custName').value.trim();
    const phone = document.getElementById('custPhone').value.trim();
    const address = document.getElementById('custAddress').value.trim();
    if (!name || !phone || !address) {
        alert("Vui lòng điền đầy đủ thông tin giao hàng!");
        return;
    }

    let orders = JSON.parse(localStorage.getItem('orders')) || [];
    let subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let shippingFee = 30000;
    const shipFast = document.getElementById('shipFast');
    if (shipFast && shipFast.checked) shippingFee = 50000;
    let total = subtotal + shippingFee;

    const paymentInput = document.querySelector('input[name="paymentMethod"]:checked');
    const paymentLabels = { payCOD: 'Thanh toán khi nhận hàng (COD)', payBank: 'Chuyển khoản ngân hàng', payWallet: 'Ví điện tử (MoMo, ZaloPay,...)' };
    const paymentMethod = paymentInput ? (paymentLabels[paymentInput.id] || 'Thanh toán khi nhận hàng (COD)') : 'Thanh toán khi nhận hàng (COD)';

    const user = getCurrentUser();
    const newOrder = {
        id: '#DH' + Date.now().toString().slice(-8),
        date: new Date().toLocaleDateString('vi-VN'),
        items: cart,
        subtotal, shippingFee, total,
        customer: { name, phone, address },
        paymentMethod,
        status: 'Đang Xử Lý',
        email: user ? user.email : null
    };

    orders.unshift(newOrder);
    localStorage.setItem('orders', JSON.stringify(orders));
    localStorage.removeItem('cart');

    const modalHtml = `
        <div class="modal fade" id="successOrderModal" tabindex="-1" data-bs-backdrop="static">
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content border-0 shadow-lg text-center p-5" style="border-radius: 16px;">
                    <div class="modal-body">
                        <i class="bi bi-check-circle-fill text-success" style="font-size: 5rem;"></i>
                        <h4 class="fw-bold mt-3 text-dark">Đặt Hàng Thành Công!</h4>
                        <p class="text-secondary mt-2">Cảm ơn bạn đã mua sắm. Đơn hàng của bạn đang được xử lý và sẽ sớm được giao.</p>
                        <button class="btn w-100 py-3 mt-3 fw-bold rounded-pill text-white" style="background-color: #ff4d4f;" onclick="window.location.href='lichsumuahang.html'">
                            XEM LỊCH SỬ ĐƠN HÀNG
                        </button>
                    </div>
                </div>
            </div>
        </div>`;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    new bootstrap.Modal(document.getElementById('successOrderModal')).show();
}
// Gắn sẵn hành động cho nút "Thanh Toán" nằm trong khung giỏ hàng (popup)
// ở mọi trang: khi bấm vào, nếu giỏ hàng có sản phẩm thì đóng khung giỏ
// hàng lại và chuyển hẳn sang trang thanh toán
function bindCheckoutButtons() {
    const buttons = document.querySelectorAll('.modal-footer .btn-dark');
    buttons.forEach(btn => {
        if (btn.innerText.includes('Thanh Toán')) {
            btn.onclick = () => {
                let cart = JSON.parse(localStorage.getItem('cart')) || [];
                if (cart.length === 0) {
                    alert("Giỏ hàng đang trống! Hãy mua thêm đồ nhé.");
                    return;
                }
                const modalEl = document.getElementById('cartModal');
                const modalObj = bootstrap.Modal.getInstance(modalEl);
                if (modalObj) modalObj.hide();
                window.location.href = 'thanhtoan.html';
            };
        }
    });
}

/* ==========================================
   TRANG CHI TIẾT SẢN PHẨM
========================================== */
// ------------------------------------------------------------------------
// Đoạn này phục vụ trang "Chi Tiết Sản Phẩm" (detail.html): tải thông tin
// 1 sản phẩm cụ thể (dựa vào mã sản phẩm ghi trên đường link), rồi vẽ ra
// hình ảnh, giá, tùy chọn màu sắc/kích cỡ/số lượng và 2 nút "Thêm Vào Giỏ
// Hàng" / "Mua Ngay".
// ------------------------------------------------------------------------
//
// "async" và "await" bên dưới nghĩa là: "chờ tải xong dữ liệu rồi mới làm tiếp"
async function loadProductDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    const container = document.getElementById('product-detail-container');
    if (!id) {
        if (container) container.innerHTML = '<h4 class="text-center text-danger my-5">Không tìm thấy mã sản phẩm!</h4>';
        return;
    }
    try {
        const res = await fetch(`${API_URL}/${id}`);
        if (!res.ok) throw new Error("Sản phẩm không tồn tại");
        const p = await res.json();
        // Từ đây trở xuống là đoạn code "vẽ" toàn bộ giao diện trang chi tiết:
        // đường dẫn breadcrumb, ảnh sản phẩm lớn + 3 ảnh nhỏ đổi màu, tên,
        // giá, chọn màu/size/số lượng, 2 nút mua hàng, mô tả sản phẩm và
        // hướng dẫn bảo quản. Toàn bộ đoạn dưới chỉ là chữ HTML được ghép
        // lại rồi "dán" lên trang, không có logic phức tạp gì thêm.
        container.innerHTML = `
            <nav aria-label="breadcrumb" class="mb-4">
                <ol class="breadcrumb">
                    <li class="breadcrumb-item"><a href="index.html" class="text-dark text-decoration-none">Trang chủ</a></li>
                    <li class="breadcrumb-item"><a href="index.html" class="text-dark text-decoration-none">Sản phẩm</a></li>
                    <li class="breadcrumb-item active fw-medium">${p.name}</li>
                </ol>
            </nav>
            <div class="row mb-5">
                <div class="col-md-5 mb-4 mb-md-0">
                    <div class="border rounded p-2 mb-3 bg-white text-center shadow-sm">
                        <img id="main-product-img" src="${p.image}" class="img-fluid rounded" style="max-height: 450px; object-fit: contain; width: 100%; transition: filter 0.2s ease;">
                    </div>
                    <div class="d-flex gap-2">
                        <img src="${p.image}" class="thumb-img active img-thumbnail border-dark" style="width: 80px; height: 80px; object-fit: cover; cursor:pointer;" onclick="changeMainImage(this, this.src, 'none')">
                        <img src="${p.image}" class="thumb-img opacity-50 img-thumbnail" style="width: 80px; height: 80px; object-fit: cover; cursor:pointer; filter: hue-rotate(200deg) saturate(1.3);" onclick="changeMainImage(this, this.src, 'hue-rotate(200deg) saturate(1.3)')">
                        <img src="${p.image}" class="thumb-img opacity-50 img-thumbnail" style="width: 80px; height: 80px; object-fit: cover; cursor:pointer; filter: grayscale(1) brightness(0.6);" onclick="changeMainImage(this, this.src, 'grayscale(1) brightness(0.6)')">
                    </div>
                </div>
                <div class="col-md-7 ps-md-5">
                    <h2 class="fw-bold mb-2 text-dark">${p.name}</h2>
                    <h3 class="text-danger fw-bold mb-4" style="font-size: 1.8rem;">${Number(p.price).toLocaleString('vi-VN')} đ</h3>
                    <div class="mb-4">
                        <p class="fw-bold mb-2 text-dark">Màu sắc</p>
                        <div class="d-flex gap-3 mt-2">
                            <div class="color-box border border-2 border-dark rounded-circle bg-white" data-color="Trắng" data-filter="none" style="width: 25px; height: 25px; cursor: pointer;" onclick="selectColor(this)"></div>
                            <div class="color-box active border border-1 rounded-circle bg-primary" data-color="Xanh Dương" data-filter="hue-rotate(200deg) saturate(1.3)" style="width: 25px; height: 25px; cursor: pointer;" onclick="selectColor(this)"></div>
                            <div class="color-box border border-1 rounded-circle" data-color="Hồng" data-filter="hue-rotate(300deg) saturate(1.4) brightness(1.05)" style="background-color: #ffb6c1; width: 25px; height: 25px; cursor: pointer;" onclick="selectColor(this)"></div>
                            <div class="color-box border border-1 rounded-circle bg-dark" data-color="Đen" data-filter="grayscale(1) brightness(0.6)" style="width: 25px; height: 25px; cursor: pointer;" onclick="selectColor(this)"></div>
                        </div>
                    </div>
                    <div class="mb-4">
                        <p class="fw-bold mb-2 text-dark">Kích cỡ</p>
                        <div class="d-flex gap-2">
                            <span class="size-box px-3 py-1 rounded bg-white" onclick="selectSize(this)">S</span>
                            <span class="size-box active px-3 py-1 rounded bg-white" onclick="selectSize(this)">M</span>
                            <span class="size-box px-3 py-1 rounded bg-white" onclick="selectSize(this)">L</span>
                            <span class="size-box px-3 py-1 rounded bg-white" onclick="selectSize(this)">XL</span>
                        </div>
                    </div>
                    <div class="mb-4">
                        <p class="fw-bold mb-2 text-dark">Số lượng</p>
                        <div class="input-group" style="width: 140px;">
                            <button class="btn btn-outline-secondary px-3" type="button" onclick="changeDetailQty(-1)">-</button>
                            <input type="text" id="detailQty" class="form-control text-center fw-bold bg-white" value="1" readonly>
                            <button class="btn btn-outline-secondary px-3" type="button" onclick="changeDetailQty(1)">+</button>
                        </div>
                    </div>
                    <div class="d-flex flex-column flex-sm-row gap-3 mt-5">
                        <button class="btn flex-grow-1 py-3 fw-bold shadow-sm text-white" style="background: #ff4d4f; border:none;" onclick="addToCartFromDetail('${p.id}', '${String(p.name).replace(/'/g, "\\'")}', ${p.price}, '${p.image}')">THÊM VÀO GIỎ HÀNG</button>
                        <button class="btn flex-grow-1 py-3 fw-bold shadow-sm" style="border: 1px solid #ff4d4f; color: #ff4d4f; background: white;" onclick="buyNowFromDetail('${p.id}', '${String(p.name).replace(/'/g, "\\'")}', ${p.price}, '${p.image}')">MUA NGAY</button>
                    </div>
                </div>
            </div>
            <div class="border-top pt-5 mt-5">
                <h5 class="fw-bold mb-4 text-dark">MÔ TẢ SẢN PHẨM</h5>
                <p class="text-secondary" style="line-height: 1.8;">Sản phẩm <strong>${p.name}</strong> form dáng chuẩn, chất liệu thoáng mát, phù hợp cho nhiều hoạt động trong ngày.</p>
                <ul class="text-secondary" style="line-height: 1.8;">
                    <li><strong>Chất liệu:</strong> Vải cao cấp, thấm hút mồ hôi tốt.</li>
                    <li><strong>Form dáng:</strong> Thoải mái, năng động, dễ phối đồ.</li>
                </ul>
                <h5 class="fw-bold mt-5 mb-4 text-dark">HƯỚNG DẪN BẢO QUẢN</h5>
                <div class="d-flex gap-4 text-muted fs-4">
                    <i class="bi bi-droplet-half" title="Giặt tay nhẹ nhàng"></i>
                    <i class="bi bi-wind" title="Phơi nơi thoáng mát"></i>
                    <i class="bi bi-x-circle" title="Không dùng thuốc tẩy"></i>
                    <i class="bi bi-thermometer-sun" title="Ủi ở nhiệt độ thấp"></i>
                </div>
            </div>`;
        // Sau khi vẽ giao diện xong, cho ảnh lớn hiển thị đúng màu đang được
        // chọn sẵn ngay từ đầu (mặc định là màu Xanh Dương)

        const defaultColorBox = container.querySelector('.color-box.active');
        const mainImg = document.getElementById('main-product-img');
        if (defaultColorBox && mainImg) mainImg.style.filter = defaultColorBox.dataset.filter || 'none';
    } catch (err) {
        if (container) container.innerHTML = '<h4 class="text-center text-danger my-5">Lỗi tải dữ liệu sản phẩm!</h4>';
    }
}
// Khi bấm vào 1 trong 3 ảnh nhỏ (thumbnail): đổi ảnh lớn hiển thị theo ảnh
// vừa bấm, đồng thời tô viền cho ảnh nhỏ đang được chọn
function changeMainImage(element, src, filter = 'none') {
    const mainImg = document.getElementById('main-product-img');
    mainImg.src = src;
    mainImg.style.filter = filter;
    document.querySelectorAll('.thumb-img').forEach(img => {
        img.classList.remove('active', 'border-dark');
        img.classList.add('opacity-50');
    });
    element.classList.add('active', 'border-dark');
    element.classList.remove('opacity-50');
}
// Khi bấm chọn 1 màu sắc: tô viền cho màu đang chọn + đổi luôn "bộ lọc màu"
// của ảnh chính (mô phỏng sản phẩm có nhiều màu mà không cần nhiều ảnh thật)
function selectColor(element) {
    document.querySelectorAll('.color-box').forEach(box => box.classList.remove('active'));
    element.classList.add('active');
    const mainImg = document.getElementById('main-product-img');
    if (mainImg) mainImg.style.filter = element.dataset.filter || 'none';
}
// Khi bấm chọn 1 kích cỡ (S/M/L/XL): tô đậm kích cỡ đang được chọn
function selectSize(element) {
    document.querySelectorAll('.size-box').forEach(box => box.classList.remove('active'));
    element.classList.add('active');
}
// Tăng/giảm số lượng muốn mua (không cho giảm xuống dưới 1)
function changeDetailQty(delta) {
    const qtyInput = document.getElementById('detailQty');
    if (!qtyInput) return;
    let currentVal = parseInt(qtyInput.value);
    if (currentVal + delta > 0) qtyInput.value = currentVal + delta;
}
// Lấy ra kích cỡ đang được chọn (chữ S/M/L/XL)
function getSelectedSize() {
    const el = document.querySelector('.size-box.active');
    return el ? el.innerText.trim() : '';
}
// Lấy ra tên màu sắc đang được chọn
function getSelectedColorName() {
    const el = document.querySelector('.color-box.active');
    return el ? (el.dataset.color || '') : '';
}
// Hàm này chạy khi bấm nút "THÊM VÀO GIỎ HÀNG" ở trang chi tiết sản phẩm:
// gộp số lượng + màu + size đang chọn thành 1 dòng trong giỏ hàng
function addToCartFromDetail(id, name, price, image) {
    const qtyInput = document.getElementById('detailQty');
    const qty = qtyInput ? parseInt(qtyInput.value) : 1;
    const size = getSelectedSize();
    const color = getSelectedColorName();
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    // Nếu trong giỏ đã có ĐÚNG sản phẩm này với CÙNG size + CÙNG màu thì chỉ
    // cần cộng dồn thêm số lượng, không tạo thêm 1 dòng mới trong giỏ hàng
    let existingItem = cart.find(item => item.id === id && item.size === size && item.color === color);
    if (existingItem) existingItem.quantity += qty;
    else cart.push({ id, name, price, image, quantity: qty, size, color });
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartUI();
    const toastEl = document.getElementById('liveToast');
    if (toastEl && typeof bootstrap !== 'undefined') bootstrap.Toast.getOrCreateInstance(toastEl).show();
}
// Hàm này chạy khi bấm nút "MUA NGAY": vừa thêm vào giỏ hàng, vừa đưa thẳng
// người dùng sang trang thanh toán luôn (không cần tự mở giỏ hàng trước)
function buyNowFromDetail(id, name, price, image) {
    addToCartFromDetail(id, name, price, image);
    window.location.href = 'thanhtoan.html';
}

// ------------------------------------------------------------------------
// Đoạn này gồm các hàm về giỏ hàng (thêm/xóa/đổi số lượng, hiện khung giỏ
// hàng popup) được dùng CHUNG cho MỌI trang, cùng với các hàm phục vụ riêng
// trang chủ (tải sản phẩm, tìm kiếm, lọc theo danh mục, đăng ký nhận email
// ưu đãi).
// ------------------------------------------------------------------------
/* ==========================================
   GIỎ HÀNG DÙNG CHUNG & TRANG CHỦ
========================================== */
// Thêm 1 sản phẩm vào giỏ hàng từ trang chủ (không có chọn size/màu riêng)
function addToCart(id, name, price, image) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    let existingItem = cart.find(item => item.id === id && !item.size && !item.color);
    if (existingItem) existingItem.quantity += 1;
    else cart.push({ id, name, price, image, quantity: 1, size: '', color: '' });
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartUI();
    const toastEl = document.getElementById('liveToast');
    if (toastEl && typeof bootstrap !== 'undefined') bootstrap.Toast.getOrCreateInstance(toastEl).show();
}
// Tăng/giảm số lượng của 1 sản phẩm đang có trong giỏ hàng. Nếu giảm về 0
// thì tự động xóa luôn dòng sản phẩm đó khỏi giỏ hàng.
function changeCartQty(idx, delta) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (!cart[idx]) return;
    cart[idx].quantity += delta;
    if (cart[idx].quantity <= 0) cart.splice(idx, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartUI();
    if (document.getElementById('checkout-container')) renderCheckoutPage();
}
// Xóa hẳn 1 sản phẩm ra khỏi giỏ hàng
function removeFromCart(idx) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (!cart[idx]) return;
    cart.splice(idx, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartUI();
    if (document.getElementById('checkout-container')) renderCheckoutPage();
}
// Vẽ lại toàn bộ giao diện liên quan tới giỏ hàng: số hiện trên biểu tượng
// giỏ hàng (góc trên cùng) + danh sách sản phẩm bên trong khung giỏ hàng
// popup + tổng tiền
function updateCartUI() {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const countEl = document.getElementById('cart-count');
    if (countEl) countEl.innerText = cart.reduce((sum, item) => sum + item.quantity, 0);

    const cartItems = document.getElementById('cart-items');
    const totalEl = document.getElementById('cart-total');
    let total = 0;

    if (cart.length === 0) {
        if (cartItems) cartItems.innerHTML = '<div class="text-center text-muted py-4">Giỏ hàng của bạn đang trống</div>';
        if (totalEl) totalEl.innerText = '0';
        return;
    }

    if (cartItems) {
        cartItems.innerHTML = cart.map((item, idx) => {
            let itemTotal = item.price * item.quantity;
            total += itemTotal;
            return `
                <div class="d-flex justify-content-between align-items-center mb-3 border-bottom pb-3">
                    <div class="d-flex align-items-center gap-3">
                        <img src="${item.image}" class="img-thumbnail-custom" onerror="this.src='https://via.placeholder.com/60x60'">
                        <div>
                            <h6 class="mb-1 fw-bold text-dark">${item.name}</h6>
                            ${(item.size || item.color) ? `<div class="text-muted mb-1" style="font-size:0.78rem;">${item.size ? 'Size ' + item.size : ''}${item.size && item.color ? ' • ' : ''}${item.color ? 'Màu ' + item.color : ''}</div>` : ''}
                            <div class="input-group input-group-sm" style="width: 110px;">
                                <button class="btn btn-outline-secondary px-2 fw-bold" type="button" onclick="changeCartQty(${idx}, -1)">-</button>
                                <input type="text" class="form-control text-center px-0 fw-bold bg-white" value="${item.quantity}" readonly>
                                <button class="btn btn-outline-secondary px-2 fw-bold" type="button" onclick="changeCartQty(${idx}, 1)">+</button>
                            </div>
                        </div>
                    </div>
                    <div class="text-end">
                        <span class="text-danger fw-bold d-block mb-2" style="font-size: 1.1rem;">${Number(itemTotal).toLocaleString('vi-VN')} đ</span>
                        <button class="btn btn-sm btn-outline-danger px-2 py-1" onclick="removeFromCart(${idx})">
                            <i class="bi bi-trash"></i> Xóa
                        </button>
                    </div>
                </div>`;
        }).join('');
    }
    if (totalEl) totalEl.innerText = Number(total).toLocaleString('vi-VN');
}
// Tải danh sách toàn bộ sản phẩm từ kho hàng trên mạng để hiện lên trang chủ
async function loadHomeData() {
    try {
        const res = await fetch(API_URL);
        allProducts = await res.json();
        const loader = document.getElementById('loader');
        if (loader) loader.style.display = 'none';
        renderHomeProducts(allProducts);
    } catch (err) {
        const loader = document.getElementById('loader');
        if (loader) loader.innerHTML = '<p class="text-danger fw-bold">Lỗi kết nối máy chủ dữ liệu sản phẩm!</p>';
    }
}
// Vẽ ra lưới các thẻ sản phẩm (ảnh, tên, giá, nút "Thêm Vào Giỏ") trên trang chủ
function renderHomeProducts(products) {
    const container = document.getElementById('product-container');
    if (!container) return;
    if (products.length === 0) {
        container.innerHTML = '<div class="col-12 text-center text-muted py-5"><h5>Không tìm thấy sản phẩm nào.</h5></div>';
        return;
    }
    container.innerHTML = products.map(p => `
        <div class="col-12 col-md-6 col-lg-3">
            <div class="product-card h-100 d-flex flex-column p-3">
                <a href="detail.html?id=${p.id}" class="text-decoration-none text-dark d-block flex-grow-1">
                    <img src="${p.image}" class="card-img-top mb-3" alt="${p.name}" onerror="this.src='https://via.placeholder.com/280x280?text=No+Image'">
                    <div>
                        <h6 class="fw-bold mb-2" style="line-height: 1.4;">${p.name}</h6>
                        <p class="text-danger fw-bold fs-5 mb-3">${Number(p.price).toLocaleString('vi-VN')} đ</p>
                    </div>
                </a>
                <button class="btn btn-dark w-100 fw-medium rounded-1 mt-auto" onclick="addToCart('${p.id}', '${String(p.name).replace(/'/g, "\\'")}', ${p.price}, '${p.image}')">
                    Thêm Vào Giỏ
                </button>
            </div>
        </div>`).join('');
}
// Lọc lại danh sách sản phẩm theo ô tìm kiếm + danh mục đang chọn, rồi vẽ lại lưới
function filterHomeProducts() {
    const searchText = document.getElementById('searchInput').value.toLowerCase();
    const category = document.getElementById('categoryFilter').value.toLowerCase();
    const filtered = allProducts.filter(p => {
        const matchName = p.name.toLowerCase().includes(searchText);
        const matchCategory = category === 'all' || p.name.toLowerCase().includes(category);
        return matchName && matchCategory;
    });
    renderHomeProducts(filtered);
}
// Hàm này chạy khi người dùng bấm "GỬI NGAY" ở ô đăng ký nhận email ưu đãi
// dưới chân trang (chỉ hiện thông báo cảm ơn, CHƯA thực sự lưu email vào đâu cả)
function subscribeNewsletter(e) {
    e.preventDefault();
    const emailInput = document.getElementById('newsletterEmail');
    if (!emailInput || !emailInput.value.trim()) return false;
    alert('Cảm ơn bạn đã đăng ký nhận ưu đãi từ STYLESHOP!');
    emailInput.value = '';
    return false;
}

// ------------------------------------------------------------------------
// Đoạn này phục vụ trang "Quản Trị" (admin.html): hiện bảng danh sách sản
// phẩm, cho phép thêm/sửa/xóa sản phẩm (từng cái hoặc xóa nhiều cái cùng
// lúc), và tìm kiếm sản phẩm trong bảng.
//
// LƯU Ý: đây là phần DUY NHẤT thực sự "nói chuyện" với 1 địa chỉ thật trên
// Internet (API_URL ở đầu tệp) để lưu sản phẩm - khác với giỏ hàng/tài
// khoản/đơn hàng vốn chỉ lưu tạm trên trình duyệt (xem ghi chú đầu tệp).
// ------------------------------------------------------------------------
/* ==========================================
   TRANG ADMIN - QUẢN LÝ SẢN PHẨM
========================================== */
// Tải toàn bộ danh sách sản phẩm từ kho hàng trên mạng để hiện lên bảng quản trị
async function loadAdminData() {
    try {
        const res = await fetch(API_URL);
        allProducts = await res.json();
        renderAdminProducts(allProducts);
    } catch (err) {
        const tbody = document.getElementById('admin-product-list');
        if (tbody) tbody.innerHTML = '<tr><td colspan="5" class="text-danger py-4 text-center">Lỗi kết nối máy chủ dữ liệu!</td></tr>';
    }
}
// Vẽ ra từng dòng trong bảng quản trị: mã sản phẩm, ảnh, tên, giá, và các
// nút Sửa / Xóa + ô tích chọn (dùng để xóa nhiều sản phẩm cùng lúc)
function renderAdminProducts(products) {
    const tbody = document.getElementById('admin-product-list');
    if (!tbody) return;
    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="py-5 text-center text-muted">Không có sản phẩm nào.</td></tr>';
        return;
    }
    tbody.innerHTML = products.map(p => `
        <tr>
            <td class="text-center"><span class="id-badge">#${p.id}</span></td>
            <td class="text-center"><div class="d-inline-block border rounded" style="width: 56px; height: 56px; overflow: hidden;"><img src="${p.image}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.src='https://via.placeholder.com/56x56?text=No+Image'"></div></td>
            <td class="text-start"><span class="fw-bold" style="color: #0f172a;">${p.name}</span></td>
            <td class="text-center"><span class="text-danger fw-bold">${Number(p.price).toLocaleString('vi-VN')} đ</span></td>
            <td class="text-center align-middle">
                <button class="btn text-white fw-medium btn-action px-3 py-1 me-2" style="background-color: #f59e0b;" onclick="openEditModal('${p.id}')">Sửa</button>
                <button class="btn text-white fw-medium btn-action px-3 py-1 me-3" style="background-color: #ef4444;" onclick="deleteProduct('${p.id}')">Xóa</button>
                <input class="form-check-input product-checkbox" type="checkbox" value="${p.id}" onchange="updateBulkDeleteButton()">
            </td>
        </tr>`).join('');
    updateBulkDeleteButton();
}
// Lọc danh sách sản phẩm trong bảng quản trị theo ô tìm kiếm (tìm theo tên hoặc mã)
function filterAdminProducts() {
    const text = document.getElementById('adminSearchInput').value.toLowerCase();
    const filtered = allProducts.filter(p => p.name.toLowerCase().includes(text) || String(p.id).includes(text));
    renderAdminProducts(filtered);
}
// Khi tích vào ô "chọn tất cả" ở tiêu đề bảng: tự động tích (hoặc bỏ tích)
// hết toàn bộ các ô ở từng dòng sản phẩm bên dưới
function toggleSelectAll(source) {
    document.querySelectorAll('.product-checkbox').forEach(cb => cb.checked = source.checked);
    updateBulkDeleteButton();
}
// Hiện/ẩn nút "Xóa Đã Chọn" tùy theo có đang tích chọn sản phẩm nào hay
// không, đồng thời cập nhật số lượng đang chọn hiển thị ngay trên nút đó
function updateBulkDeleteButton() {
    const checkedBoxes = document.querySelectorAll('.product-checkbox:checked');
    const btn = document.getElementById('btnBulkDelete');
    if (!btn) return;
    if (checkedBoxes.length > 0) {
        btn.style.display = 'inline-block';
        document.getElementById('selectedCount').innerText = checkedBoxes.length;
    } else {
        btn.style.display = 'none';
        const selectAll = document.getElementById('selectAllCheckbox');
        if (selectAll) selectAll.checked = false;
    }
}
// Xóa cùng lúc tất cả sản phẩm đang được tích chọn (sau khi hỏi xác nhận)
async function deleteSelectedProducts() {
    const checkedBoxes = document.querySelectorAll('.product-checkbox:checked');
    if (checkedBoxes.length === 0) return;
    if (confirm(`Bạn có chắc chắn muốn xóa ${checkedBoxes.length} sản phẩm?`)) {
        const ids = Array.from(checkedBoxes).map(cb => cb.value);
        try {
            await Promise.all(ids.map(id => fetch(`${API_URL}/${id}`, { method: 'DELETE' })));
            alert(`Đã xóa thành công ${checkedBoxes.length} sản phẩm!`);
            loadAdminData();
        } catch (err) { alert("Lỗi mạng!"); }
    }
}
// Mở cửa sổ popup để THÊM sản phẩm mới: xóa trắng các ô nhập trong form
function openProductModal() {
    document.getElementById('modalTitle').innerText = 'Thêm Sản Phẩm Mới';
    ['prodId', 'prodName', 'prodPrice', 'prodImage'].forEach(id => document.getElementById(id).value = '');
    new bootstrap.Modal(document.getElementById('productModal')).show();
}
// Mở cửa sổ popup để SỬA 1 sản phẩm: điền sẵn thông tin hiện có của sản
// phẩm đó vào form để người dùng chỉnh sửa
function openEditModal(id) {
    const p = allProducts.find(item => item.id === id);
    if (!p) return;
    document.getElementById('modalTitle').innerText = 'Chỉnh Sửa Sản Phẩm';
    document.getElementById('prodId').value = p.id;
    document.getElementById('prodName').value = p.name;
    document.getElementById('prodPrice').value = p.price;
    document.getElementById('prodImage').value = p.image;
    new bootstrap.Modal(document.getElementById('productModal')).show();
}
// Hàm này chạy khi bấm nút "Lưu Thay Đổi" trong popup thêm/sửa sản phẩm.
// Nếu đang SỬA (đã có mã sản phẩm) thì gửi lệnh CẬP NHẬT lên kho hàng; nếu
// đang THÊM MỚI thì gửi lệnh TẠO MỚI. Cả hai đều là gửi dữ liệu lên API_URL.
async function saveProduct() {
    const id = document.getElementById('prodId').value;
    const name = document.getElementById('prodName').value.trim();
    const price = document.getElementById('prodPrice').value;
    const image = document.getElementById('prodImage').value.trim();
    if (!name || !price || !image) { alert("Vui lòng nhập đầy đủ!"); return; }
    const payload = { name, price: Number(price), image };
    try {
        if (id) await fetch(`${API_URL}/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        else await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        bootstrap.Modal.getInstance(document.getElementById('productModal')).hide();
        loadAdminData();
    } catch (err) { alert("Lỗi mạng!"); }
}
// Xóa 1 sản phẩm duy nhất (sau khi hỏi xác nhận)
async function deleteProduct(id) {
    if (confirm("Bạn có chắc chắn muốn xóa sản phẩm này?")) {
        try { await fetch(`${API_URL}/${id}`, { method: 'DELETE' }); loadAdminData(); }
        catch (err) { alert("Lỗi khi xóa!"); }
    }
}
