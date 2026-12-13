import"../../modulepreload-polyfill-P2Xu9kJm.js";/* empty css                 */var e=[{name:`Flipper Zero`,price:`0.50`,img:`https://hackerwarehouse.com/wp-content/uploads/2022/09/flipper-zero-ss20220830-510x298.jpg`},{name:`USB Killer`,price:`1.00`,img:`/Images/th.jpg`},{name:`USB-C Killer`,price:`1.00`,img:`/Images/USB-C_Killer.jpg`},{name:`Lightning Killer`,price:`1.00`,img:`/Images/Lightning_Killer.jpg`},{name:`Mini USB Killer`,price:`1.00`,img:`/Images/Mini_USB%20%20Killer.jpg`},{name:`Hunter Cat`,price:`10.00`,img:`/Images/Hunter-Cat-v1.1-510x320.jpg`},{name:`iCopy-XS`,price:`6.00`,img:`/Images/icopy-xs-nikola.t.labs-rfid.cloner-454A0297a-510x339.jpg`},{name:`LAN Tap Pro`,price:`5.00`,img:`/Images/lantappro-019a-1024-510x383.jpg`}],t=[],n=document.getElementById(`cart-items`);function r(){n.innerHTML=``,t.forEach(e=>{let t=document.createElement(`div`);t.classList.add(`cart-item`),t.innerHTML=`
            <h3>${e.name}</h3>
            <p>$${e.price}</p>
        `,n.appendChild(t)})}window.addToCart=function(e,n){let i={name:e,price:n};t.push(i),r()},window.onload=function(){r();let t=this.document.getElementById(`Store_Grid`);e.forEach(e=>{let n=document.createElement(`div`);document.createElement(`img`),document.createElement(`p`),document.createElement(`p`),document.createElement(`button`),n.innerHTML=`
        <img src='${e.img}'>

        <P>${e.name}</p>

        <p>$${e.price}</p>

        <button onclick="addToCart('${e.name}', ${e.price})">Add To Cart</button>
        `,t.appendChild(n)})};function i(e,t){let n=document.getElementById(`Cart`),r=document.createElement(`p`);r.innerText=t.target.innerText+` :: `+e,n.append(r)}window.onType=function(){console.log(`hi`);let t=document.getElementById(`searchbar`),n=e.filter(e=>e.name.includes(t.value));t.value.length===0&&(n=[]);let r=document.getElementById(`results`);r.replaceChildren();for(let e of n){let t=document.createElement(`div`),n=document.createElement(`p`);n.innerText=e.name,n.addEventListener(`click`,i.bind(null,e.price)),t.append(n),r.append(t)}};