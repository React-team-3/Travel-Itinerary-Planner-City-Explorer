import React from 'react'
import styles from './Dashboard.module.css'
export default function Dashboard() {
  return (
    <div className={styles.dash}>
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold mb-1">Good morning</h2>
          <p className="text-muted mb-0">
            Ready to plan your next adventure?
          </p>
        </div>
        <button className="btn btn-success align-self-start align-self-sm-auto">
          <i className="fa-solid fa-wand-magic-sparkles me-2"></i>
          Generate a trip
        </button>
      </div>
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <div className={`${styles.card} card h-100 p-3`}>
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <p className="text-muted mb-2">Total Trips</p>
                <h3 className="fw-bold mb-0"></h3>
              </div>
              <i className="fa-solid fa-suitcase-rolling fs-3 text-success"></i>
            </div>
          </div>
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <div className={`${styles.card} card h-100 p-3`}>
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <p className="text-muted mb-2">Upcoming</p>
                <h3 className="fw-bold mb-0"></h3>
              </div>
              <i className="fa-solid fa-calendar-days fs-3 text-warning"></i>
            </div>
          </div>
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <div className={`${styles.card} card h-100 p-3`}>
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <p className="text-muted mb-2">Completed</p>
                <h3 className="fw-bold mb-0"></h3>
              </div>
              <i className="fa-solid fa-circle-check fs-3 text-success"></i>
            </div>
          </div>
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <div className={`${styles.card} card h-100 p-3`}>
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <p className="text-muted mb-2">Total Budgets</p>
                <h3 className="fw-bold mb-0"></h3>
              </div>
              <i className="fa-solid fa-wallet fs-3 text-primary"></i>
            </div>
          </div>
        </div>
      </div>
      <div className="row g-3 mb-4">
        <div className="col-12 col-lg-7">
          <div className={`${styles.card} card p-3`}>
            <h5 className="fw-bold mb-3">Upcoming Trip</h5>
            <div className="row g-3">
              <div className="col-12 col-md-5">
                <img src="" alt="" className="img-fluid rounded-3 w-100" />
              </div>
              <div className="col-12 col-md-7">
                <div className="d-flex flex-column gap-2">
                  <h5 className="fw-bold mb-0">
                    trip name
                  </h5>
                  <p className="text-muted mb-0">
                    destination
                  </p>
                  <div className="d-flex align-items-center gap-2">
                    <i className="fa-regular fa-calendar text-success"></i>
                    <span>date</span>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <i className="fa-solid fa-users text-success"></i>
                    <span>travelers</span>
                  </div>
                  <button className={styles.btn2}>
                    View Details
                    <i className="fa-solid fa-arrow-right ms-2"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-12 col-lg-5">
          <div className={`${styles.card} card p-3 h-100`}>
            <h5 className="fw-bold mb-3">Budget Overview</h5>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted">Total Budget</span>
              <h5 className="fw-bold mb-0">$2,500</h5>
            </div>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted">Spent</span>
              <h5 className="fw-bold mb-0">$1,200</h5>
            </div>

            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="text-muted">Remaining</span>
              <h5 className="fw-bold mb-0 text-success">$1,300</h5>
            </div>
            <div className={styles.pro1}>
              <div className={styles.pro2}></div>
            </div>
            <p className="text-muted small mt-2 mb-0">
              48% of your budget used
            </p>
          </div>
        </div>
      </div>
        <div className="row g-3 mb-4">
          <div className="col-12 col-lg-5">
            <div className={`${styles.card} card p-3 h-100`}>
              <h5 className="fw-bold mb-3">Recent Trips</h5>
              <div className={styles.sec1}> <img src="" alt="" /></div>
              <span className={styles.sec2}>Completed</span>
              <div className="mt-3">
                <h5 className="fw-bold">Trip Name</h5>
                <p className="text-muted mb-2">Destination</p>
              </div>
            </div>
          </div>
          <div className="col-12 col-lg-5">
            <div className={`${styles.card} card p-3 h-100`}>
              <h5 className="fw-bold mb-3">Recent Activities</h5>
              <div className="d-flex align-items-center gap-3 mb-4">
                <i className="fa-solid fa-plane text-success"></i>
                <div>
                  <h6 className="mb-1">Trip Created</h6>
                  <small className="text-muted">Your new trip was created</small>
                </div>
              </div>
              <div className="d-flex align-items-center gap-3 mb-4">
                <i className="fa-solid fa-wallet text-warning"></i>
                <div>
                  <h6 className="mb-1">Budget Updated</h6>
                  <small className="text-muted">Your trip budget was updated</small>
                </div>
              </div>
              <div className="d-flex align-items-center gap-3">
                <i className="fa-solid fa-heart text-danger"></i>
                <div>
                  <h6 className="mb-1">New Favorite</h6>
                  <small className="text-muted">Added to favorites</small>
                </div>
              </div>
            </div>
          </div>
          <div className="col-12 col-lg-2">
            <div className={`${styles.card} card p-3 h-100 text-center`}>
              <h5 className="fw-bold mb-3">Weather</h5>
              <i className="fa-solid fa-cloud-sun text-warning fs-1 mb-3"></i>
              <h3 className="fw-bold">--°C</h3>
              <small className="text-muted">Temperature</small>
              <hr/>
              <small className="text-muted">Humidity</small>
              <p className="fw-bold mb-2">--%</p>
              <small className="text-muted">Wind</small>
              <p className="fw-bold mb-0">-- km/h</p>
            </div>
          </div>
        </div>
      </div>
    
  )

}
