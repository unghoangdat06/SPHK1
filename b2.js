/**
 * QUẢN LÝ DỮ LIỆU & LOGIC
 */
const KEYS = {
    USERS: 'users_data',
    POSTS: 'posts_data',
    SESSION: 'current_session'
};

const app = {
    // 1. KHỞI TẠO & AUTH
    init: function() {
        // Tạo dữ liệu mẫu nếu chưa có
        if (!localStorage.getItem(KEYS.USERS)) {
            const defaultUsers = [
                { username: 'admin', password: '123', role: 'admin', created: new Date().toISOString() },
                { username: 'user1', password: '123', role: 'user', created: new Date().toISOString() }
            ];
            localStorage.setItem(KEYS.USERS, JSON.stringify(defaultUsers));
        }
        if (!localStorage.getItem(KEYS.POSTS)) localStorage.setItem(KEYS.POSTS, JSON.stringify([]));

        // Kiểm tra session
        this.checkSession();
        
        // Gắn sự kiện cho nút chuyển đổi Login/Register (Code cũ của bạn)
        const container = document.getElementById("container");
        document.getElementById("register").addEventListener("click", () => container.classList.add("active"));
        document.getElementById("login").addEventListener("click", () => container.classList.remove("active"));

        // Gắn sự kiện Submit Form
        document.getElementById('form-register').onsubmit = (e) => { e.preventDefault(); this.handleRegister(); };
        document.getElementById('form-login').onsubmit = (e) => { e.preventDefault(); this.handleLogin(); };
    },

    getData: (key) => JSON.parse(localStorage.getItem(key)) || [],
    setData: (key, data) => localStorage.setItem(key, JSON.stringify(data)),

    // 2. XỬ LÝ LOGIN / REGISTER
    handleRegister: function() {
        const u = document.getElementById('reg-username').value.trim();
        const p = document.getElementById('reg-password').value.trim();
        
        // Regex kiểm tra (như code cũ của bạn)
        if (u.length < 3) return alert("Tên đăng nhập quá ngắn!");
        if (p.length < 6) return alert("Mật khẩu phải từ 6 ký tự!");

        const users = this.getData(KEYS.USERS);
        if (users.some(user => user.username === u)) return alert("Tên đăng nhập đã tồn tại!");

        users.push({ username: u, password: p, role: 'user', created: new Date().toISOString() });
        this.setData(KEYS.USERS, users);
        alert("Đăng ký thành công! Vui lòng đăng nhập.");
        document.getElementById("container").classList.remove("active"); // Chuyển về tab login
    },

    handleLogin: function() {
        const u = document.getElementById('login-username').value.trim();
        const p = document.getElementById('login-password').value.trim();
        const users = this.getData(KEYS.USERS);

        const user = users.find(acc => acc.username === u && acc.password === p);
        if (user) {
            sessionStorage.setItem(KEYS.SESSION, JSON.stringify(user));
            this.checkSession();
        } else {
            alert("Sai tên đăng nhập hoặc mật khẩu!");
        }
    },

    logout: function() {
        sessionStorage.removeItem(KEYS.SESSION);
        location.reload(); // Tải lại trang để về màn hình login
    },

    checkSession: function() {
        const user = JSON.parse(sessionStorage.getItem(KEYS.SESSION));
        if (user) {
            // Đã login -> Ẩn login form, hiện dashboard
            document.body.classList.add('logged-in');
            document.getElementById('main-dashboard').classList.remove('hidden');
            
            // Hiển thị thông tin user
            document.getElementById('current-user-name').innerText = user.username;
            document.getElementById('current-user-role').innerText = user.role.toUpperCase();

            // Phân quyền menu
            if (user.role === 'admin') {
                document.getElementById('menu-admin-users').classList.remove('hidden');
                this.renderAdminUsers(); // Mặc định admin vào trang quản lý user
            } else {
                document.getElementById('menu-admin-users').classList.add('hidden');
                this.renderHome(); // User vào bảng tin
            }
        }
    },

    // 3. CHỨC NĂNG RENDER GIAO DIỆN (Dashboard)
    
    // 3.1 Trang Bảng tin (Home)
    renderHome: function() {
        const user = JSON.parse(sessionStorage.getItem(KEYS.SESSION));
        const posts = this.getData(KEYS.POSTS);
        // Lọc bài: Bài công khai HOẶC Bài của chính mình
        const feed = posts.filter(p => p.status === 'public' || p.author === user.username);
        
        let html = `<h2>Bảng Tin Chung</h2>`;
        feed.reverse().forEach(p => { // Mới nhất lên đầu
            const isLiked = p.likes && p.likes.includes(user.username);
            html += `
            <div class="card">
                <div style="display:flex; justify-content:space-between; color:#666; font-size:13px; margin-bottom:10px;">
                    <span><strong>${p.author}</strong> • ${p.topic}</span>
                    <span>${new Date(p.created).toLocaleDateString()}</span>
                </div>
                <h3 style="color:#2da0a8">${p.title}</h3>
                <p style="margin:10px 0">${p.content}</p>
                <hr style="border:0; border-top:1px solid #eee; margin:10px 0;">
                
                <div>
                    <button class="btn-primary" onclick="app.toggleLike(${p.id})">
                        ${isLiked ? '♥ Đã Like' : '♡ Like'} (${p.likes ? p.likes.length : 0})
                    </button>
                    <div style="margin-top:10px;">
                        <strong>Bình luận:</strong>
                        <div style="background:#f9f9f9; padding:10px; margin-top:5px; max-height:100px; overflow-y:auto">
                            ${(p.comments || []).map(c => `<div style="font-size:13px"><b>${c.user}:</b> ${c.text}</div>`).join('')}
                        </div>
                        <div style="display:flex; margin-top:5px;">
                            <input type="text" id="comment-${p.id}" placeholder="Viết bình luận..." class="form-control">
                            <button class="btn-primary" style="margin-left:5px" onclick="app.addComment(${p.id})">Gửi</button>
                        </div>
                    </div>
                </div>
            </div>`;
        });
        document.getElementById('content-body').innerHTML = html;
    },

    // 3.2 Trang Quản lý bài viết của tôi (Thêm/Sửa/Xóa)
    renderMyPosts: function() {
        const user = JSON.parse(sessionStorage.getItem(KEYS.SESSION));
        const posts = this.getData(KEYS.POSTS).filter(p => p.author === user.username);

        let html = `
            <div style="display:flex; justify-content:space-between; align-items:center">
                <h2>Bài Viết Của Tôi</h2>
                <button class="btn-primary" onclick="app.renderPostForm()">+ Viết bài mới</button>
            </div>
            <div style="margin-top:20px">
        `;
        
        posts.reverse().forEach(p => {
            html += `
            <div class="card">
                <h3>${p.title} <span class="status-badge ${p.status === 'public' ? 'badge-public' : 'badge-private'}">${p.status}</span></h3>
                <p>${p.topic} - ${new Date(p.created).toLocaleDateString()}</p>
                <div style="margin-top:10px">
                    <button class="btn-danger" onclick="app.deletePost(${p.id})">Xóa</button>
                </div>
            </div>`;
        });
        html += `</div>`;
        document.getElementById('content-body').innerHTML = html;
    },

    renderPostForm: function() {
        const html = `
            <h2>Thêm bài viết mới</h2>
            <div class="card">
                <div class="form-group"><label>Tiêu đề</label><input id="p-title" class="form-control"></div>
                <div class="form-group"><label>Chủ đề</label><input id="p-topic" class="form-control"></div>
                <div class="form-group"><label>Nội dung</label><textarea id="p-content" class="form-control" rows="4"></textarea></div>
                <div class="form-group"><label>Trạng thái</label>
                    <select id="p-status" class="form-control">
                        <option value="public">Công khai</option>
                        <option value="private">Riêng tư</option>
                    </select>
                </div>
                <button class="btn-primary" onclick="app.savePost()">Lưu bài viết</button>
                <button class="btn-danger" style="background:#888" onclick="app.renderMyPosts()">Hủy</button>
            </div>
        `;
        document.getElementById('content-body').innerHTML = html;
    },

    savePost: function() {
        const title = document.getElementById('p-title').value;
        const content = document.getElementById('p-content').value;
        const topic = document.getElementById('p-topic').value;
        const status = document.getElementById('p-status').value;

        if (!title || !content) return alert("Vui lòng nhập đủ thông tin");

        const user = JSON.parse(sessionStorage.getItem(KEYS.SESSION));
        const posts = this.getData(KEYS.POSTS);
        
        posts.push({
            id: Date.now(),
            author: user.username,
            title, content, topic, status,
            created: new Date().toISOString(),
            likes: [], comments: []
        });

        this.setData(KEYS.POSTS, posts);
        alert("Đã đăng bài!");
        this.renderMyPosts();
    },

    deletePost: function(id) {
        if(!confirm("Bạn chắc chắn muốn xóa?")) return;
        let posts = this.getData(KEYS.POSTS);
        posts = posts.filter(p => p.id !== id);
        this.setData(KEYS.POSTS, posts);
        this.renderMyPosts();
    },

    // 3.3 Tương tác (Like/Comment)
    toggleLike: function(id) {
        const user = JSON.parse(sessionStorage.getItem(KEYS.SESSION));
        let posts = this.getData(KEYS.POSTS);
        const post = posts.find(p => p.id === id);
        
        if (post.author === user.username) return alert("Không thể tự like bài mình!");
        
        if (!post.likes) post.likes = [];
        if (post.likes.includes(user.username)) {
            post.likes = post.likes.filter(u => u !== user.username);
        } else {
            post.likes.push(user.username);
        }
        
        this.setData(KEYS.POSTS, posts);
        this.renderHome(); // Render lại để cập nhật số like
    },

    addComment: function(id) {
        const user = JSON.parse(sessionStorage.getItem(KEYS.SESSION));
        const text = document.getElementById(`comment-${id}`).value;
        if(!text) return;

        let posts = this.getData(KEYS.POSTS);
        const post = posts.find(p => p.id === id);
        if(!post.comments) post.comments = [];
        
        post.comments.push({ user: user.username, text: text, time: new Date() });
        this.setData(KEYS.POSTS, posts);
        this.renderHome();
    },

    // 3.4 Trang Admin: Quản lý User
    renderAdminUsers: function() {
        const currentUser = JSON.parse(sessionStorage.getItem(KEYS.SESSION));
        if(currentUser.role !== 'admin') return alert("Không có quyền!");

        const users = this.getData(KEYS.USERS);
        let html = `<h2>Quản lý tài khoản</h2>
        <div class="card">
            <div style="margin-bottom:10px">
                <input id="new-user-name" placeholder="Username mới" style="padding:5px">
                <input id="new-user-pass" placeholder="Password" style="padding:5px">
                <button class="btn-primary" onclick="app.adminCreateUser()">Tạo User</button>
            </div>
            <table>
                <thead><tr><th>User</th><th>Role</th><th>Ngày tạo</th><th>Hành động</th></tr></thead>
                <tbody>`;
        
        users.forEach(u => {
            html += `<tr>
                <td>${u.username}</td>
                <td><span class="status-badge ${u.role==='admin'?'badge-private':'badge-public'}">${u.role}</span></td>
                <td>${new Date(u.created).toLocaleDateString()}</td>
                <td>${u.username !== currentUser.username ? `<button class="btn-danger" onclick="app.adminDeleteUser('${u.username}')">Xóa</button>` : ''}</td>
            </tr>`;
        });
        html += `</tbody></table></div>`;
        document.getElementById('content-body').innerHTML = html;
    },

    adminCreateUser: function() {
        const u = document.getElementById('new-user-name').value;
        const p = document.getElementById('new-user-pass').value;
        if(!u || !p) return alert("Thiếu thông tin");
        
        let users = this.getData(KEYS.USERS);
        if(users.some(user => user.username === u)) return alert("Trùng tên");
        
        users.push({ username: u, password: p, role: 'user', created: new Date().toISOString() });
        this.setData(KEYS.USERS, users);
        this.renderAdminUsers();
    },

    adminDeleteUser: function(username) {
        if(!confirm("Xóa user này?")) return;
        let users = this.getData(KEYS.USERS).filter(u => u.username !== username);
        this.setData(KEYS.USERS, users);
        this.renderAdminUsers();
    },

    // 3.5 Trang Thống kê
    renderStats: function() {
        const user = JSON.parse(sessionStorage.getItem(KEYS.SESSION));
        const posts = this.getData(KEYS.POSTS);
        const users = this.getData(KEYS.USERS);

        let html = `<h2>Thống kê</h2><div style="display:grid; grid-template-columns:1fr 1fr; gap:20px">`;
        
        if (user.role === 'admin') {
            const totalLikes = posts.reduce((sum, p) => sum + (p.likes ? p.likes.length : 0), 0);
            html += `
                <div class="card"><h3>Tổng User</h3><h1>${users.length}</h1></div>
                <div class="card"><h3>Tổng Bài viết</h3><h1>${posts.length}</h1></div>
                <div class="card"><h3>Tổng Like toàn sàn</h3><h1>${totalLikes}</h1></div>
            `;
        } else {
            const myPosts = posts.filter(p => p.author === user.username);
            const myLikes = myPosts.reduce((sum, p) => sum + (p.likes ? p.likes.length : 0), 0);
            html += `
                <div class="card"><h3>Bài viết của tôi</h3><h1>${myPosts.length}</h1></div>
                <div class="card"><h3>Like nhận được</h3><h1>${myLikes}</h1></div>
            `;
        }
        html += `</div>`;
        document.getElementById('content-body').innerHTML = html;
    }
};

// Chạy ứng dụng
app.init();